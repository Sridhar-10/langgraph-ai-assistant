
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_chroma import Chroma
from pathlib import Path
import hashlib
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.rag.ingest import load_and_split_documents


# Local embedding model
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)


# ChromaDB configuration
VECTOR_DB_PATH = "chroma_db"

COLLECTION_NAME = "resume_documents"


def create_vector_store():

    chunks = load_and_split_documents()

    vector_store = Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=VECTOR_DB_PATH,
    )

    # Create stable IDs to avoid duplicate chunks
    # when ingestion is run again.
    import hashlib

    ids = []

    for chunk in chunks:

        unique_text = (
            f"{chunk.metadata.get('source', '')}:"
            f"{chunk.metadata.get('page', '')}:"
            f"{chunk.page_content}"
        )

        ids.append(
            hashlib.sha256(
                unique_text.encode("utf-8")
            ).hexdigest()
        )

    # Add or update documents in ChromaDB
    vector_store.add_documents(
        documents=chunks,
        ids=ids,
    )

    print("Documents successfully stored in ChromaDB!")

    return vector_store


def get_vector_store():

    return Chroma(
        collection_name=COLLECTION_NAME,
        embedding_function=embeddings,
        persist_directory=VECTOR_DB_PATH,
    )



def search_documents(
    query: str,
    k: int = 3,
    thread_id: str | None = None,
):
    vector_store = get_vector_store()

    search_filter = (
        {"thread_id": thread_id}
        if thread_id
        else None
    )

    results = vector_store.similarity_search(
        query,
        k=k,
        filter=search_filter,
    )

    return results





def ingest_uploaded_pdf(
    file_path: str,
    thread_id: str,
    file_id: str,
) -> int:
    """
    Load an uploaded PDF, clean extracted text,
    split it into chunks and store embeddings in ChromaDB.
    """

    loader = PyPDFLoader(file_path)
    documents = loader.load()

    if not documents:
        raise ValueError("No readable content found in the PDF.")

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )

    chunks = text_splitter.split_documents(documents)

    if not chunks:
        raise ValueError("No text chunks could be extracted.")

    # Clean invalid Unicode characters
    for chunk in chunks:
        chunk.page_content = (
            chunk.page_content
            .encode("utf-8", errors="replace")
            .decode("utf-8")
        )

        chunk.metadata["thread_id"] = thread_id
        chunk.metadata["file_id"] = file_id

    # Generate stable document IDs
    ids = [
        hashlib.sha256(
            f"{file_id}:{index}:{chunk.page_content}".encode("utf-8")
        ).hexdigest()
        for index, chunk in enumerate(chunks)
    ]

    vector_store = get_vector_store()

    vector_store.add_documents(
        documents=chunks,
        ids=ids,
    )

    return len(chunks)

def delete_uploaded_document(
    thread_id: str,
    file_id: str,
):
    """
    Delete all indexed chunks belonging to an uploaded PDF.
    """

    vector_store = get_vector_store()

    vector_store.delete(
        where={
            "$and": [
                {"thread_id": thread_id},
                {"file_id": file_id},
            ]
        }
    )




if __name__ == "__main__":


    create_vector_store()

    query = input("Enter your question: ")

    results = search_documents(query, k=3)

    for index, result in enumerate(results, start=1):

        print(f"\n--- Result {index} ---")
        print(result.page_content)
        print("Source:", result.metadata.get("source"))
        print("Page:", result.metadata.get("page", 0) + 1)