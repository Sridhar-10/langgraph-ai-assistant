
from pathlib import Path

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter


# Document location
DOCUMENT_PATH = Path("data/documents/Sridhar_CV_SDE.pdf")


def load_and_split_documents():

    if not DOCUMENT_PATH.exists():
        raise FileNotFoundError(
            f"Document not found: {DOCUMENT_PATH}"
        )

    # Step 1: Load PDF
    loader = PyPDFLoader(str(DOCUMENT_PATH))

    documents = loader.load()

    print(f"Loaded {len(documents)} pages")

    # Step 2: Split documents
    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )

    chunks = text_splitter.split_documents(documents)

    print(f"Created {len(chunks)} chunks")

    return chunks


if __name__ == "__main__":

    chunks = load_and_split_documents()

    for index, chunk in enumerate(chunks[:3]):

        print(f"\n--- Chunk {index + 1} ---")
        print(chunk.page_content)
        print("Metadata:", chunk.metadata)
