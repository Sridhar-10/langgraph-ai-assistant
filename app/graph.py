from langgraph.graph import MessagesState , StateGraph, START, END
from langgraph.checkpoint.memory import InMemorySaver
from langgraph.prebuilt import ToolNode, tools_condition
from langchain_core.messages import HumanMessage,SystemMessage
from langchain_core.runnables import RunnableConfig
from app.rag.retriever import search_documents
from app.models import llm
from app.tools import tools


# Give the LLM access to our tools
llm_with_tools=llm.bind_tools(tools)

# Agent node

def agent(state: MessagesState, config: RunnableConfig):
    system_prompt = (
        "You are a helpful AI assistant. "
        "Use available tools whenever needed. "
        "When users ask about uploaded documents, use the "
        "retrieved document context provided below. "
        "Never invent information from uploaded documents. "
        "If the retrieved context does not contain the answer, "
        "clearly explain that."
    )

    messages = state["messages"]
    document_context = ""

    # Retrieve documents for the latest user message.
    if messages and isinstance(messages[-1], HumanMessage):
        thread_id = config.get("configurable", {}).get("thread_id")
        question = messages[-1].content

        if thread_id and isinstance(question, str):
            try:
                documents = search_documents(
                    query=question,
                    k=4,
                    thread_id=thread_id,
                )

                print("RAG THREAD ID:", thread_id)
                print("RAG DOCUMENTS FOUND:", len(documents))
                print("RAG DOCUMENTS FOUND:", len(documents))

                if documents:
                    document_context = "\n\n".join(
                        [
                            (
                                f"Document section {index}\n"
                                f"Page: {doc.metadata.get('page', 'Unknown')}\n"
                                f"Content: {doc.page_content}"
                            )
                            for index, doc in enumerate(documents, 1)
                        ]
                    )

            except Exception as error:
                print("RAG RETRIEVAL ERROR:", error)

    if document_context:
        system_prompt += (
            "\n\nRelevant content retrieved from PDFs uploaded "
            "in this conversation:\n"
            f"{document_context}\n\n"
            "Use this content when answering document-related "
            "questions. Do not claim that no document was uploaded."
        )

    system_message = SystemMessage(content=system_prompt)

    response = llm_with_tools.invoke(
        [system_message] + messages
    )

    return {"messages": [response]}

# Create graph builder
builder=StateGraph(MessagesState)

# Register nodes
builder.add_node("agent",agent)
builder.add_node("tools",ToolNode(tools))

# Define starting point
builder.add_edge(START, "agent")

# Decide whether to execute tools or finish
builder.add_conditional_edges("agent",tools_condition,{
    "tools":"tools",
    END:END
})


#  After executing tools, return to the agent
builder.add_edge("tools", "agent")

# Configure conversation memory
memory =InMemorySaver()

# Compile the agent graph
graph =builder.compile(checkpointer=memory)