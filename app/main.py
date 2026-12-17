
from langchain_core.messages import HumanMessage
from app.graph import graph
from app.models import llm


def chatbot():

    print("Welcome to Great Girigalan Magic Show!")
    print("Type 'exit' to quit the chatbot.")


     # Identify this conversation

    config={
         "configurable":{
             "thread_id":"conversation-001",
         }
     }

    while True:
        user_input=input("You:")

        if user_input.lower()=="exit":
            print("Goodbye!")
            break

        try:
            response= graph.invoke({
                "messages":[
                    HumanMessage(content=user_input)
                ]
            }, 
            config=config
            )
            print("Sridhar:", response["messages"][-1].content)

        except Exception as e:
            print("Error:", str(e))

if __name__=="__main__":
    chatbot()

            


    