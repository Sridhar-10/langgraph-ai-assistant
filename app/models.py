import os

from dotenv import load_dotenv
from langchain_groq import ChatGroq



load_dotenv()  # Load environment variables from .env file


# Initialize Google Generative AI model
llm = ChatGroq(
    model=os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
    temperature=0.7,
    max_retries=2,
)