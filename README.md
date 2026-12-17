# LangGraph AI Assistant

An AI-powered conversational assistant built using **LangGraph, Groq, FastAPI, React, TypeScript, and ChromaDB**. The application supports intelligent conversations, tool calling, document-based question answering (RAG), PDF uploads, and real-time streaming responses.

The goal of this project is to explore and implement practical AI agent workflows by combining LLMs, tools, retrieval-augmented generation, and a modern conversational interface.

## Features

### AI Conversations

- Interactive conversations powered by Groq LLMs.
- LangGraph-based agent orchestration.
- Context-aware conversations using thread-based checkpointing.
- Real-time streaming responses using Server-Sent Events (SSE).

### AI Agent and Tool Calling

The agent can use tools to perform tasks instead of relying only on language model responses.

Currently implemented tools include:

- **Calculator:** Addition and multiplication.
- **Weather:** Retrieve weather information using Open-Meteo.
- **Temperature Conversion:** Convert Celsius to Fahrenheit.
- **Document Search:** Retrieve relevant information from uploaded documents using RAG.

### Retrieval-Augmented Generation (RAG)

- Upload PDF documents and ask questions about their contents.
- Extract PDF text using PyPDFLoader.
- Split documents into smaller chunks.
- Generate vector embeddings using HuggingFace sentence-transformer models.
- Store and retrieve document embeddings using ChromaDB.
- Retrieve relevant document chunks before generating answers.
- Scope uploaded document retrieval using conversation/thread metadata.

### PDF Management

- Upload PDF documents through the chat interface.
- Preview attachments before sending.
- Upload documents when submitting a chat message.
- Associate uploaded documents with conversations.
- Remove uploaded documents and their corresponding vector embeddings through the backend API.

### Streaming Responses

- Stream AI-generated responses token by token.
- Display responses progressively in the frontend.
- Handle streaming completion and errors through SSE events.

### Modern Chat Interface

- ChatGPT-inspired light theme.
- Responsive conversation sidebar.
- Conversation history stored in browser localStorage.
- Markdown rendering.
- Table, list, and code-block support.
- PDF attachment previews.
- Smooth UI transitions and loading animations.

---

## Technology Stack

| Category         | Technologies                      |
| ---------------- | --------------------------------- |
| Frontend         | React, TypeScript, Vite           |
| Styling          | Tailwind CSS                      |
| UI Icons         | Lucide React                      |
| Markdown         | React Markdown, Remark GFM        |
| Backend          | Python, FastAPI                   |
| AI Orchestration | LangGraph                         |
| LLM Integration  | LangChain, ChatGroq               |
| Language Model   | Groq-hosted `openai/gpt-oss-20b`  |
| Vector Database  | ChromaDB                          |
| Embeddings       | HuggingFace Sentence Transformers |
| PDF Processing   | PyPDFLoader, pypdf                |
| Streaming        | Server-Sent Events (SSE)          |
| Weather API      | Open-Meteo                        |

## Architecture

The application follows a frontend-backend architecture with LangGraph managing the AI agent workflow.

```text
                    React Frontend
                          |
                          |
                    FastAPI Backend
                          |
                          |
                    LangGraph Agent
                          |
              +-----------+-----------+
              |           |           |
              v           v           v
           Groq LLM    Agent Tools    RAG
                          |            |
                   +------+----+       |
                   |           |       v
               Calculator   Weather  ChromaDB
                                      ^
                                      |
                                PDF Ingestion
                                      |
                              PyPDFLoader
                                      |
                              Text Splitter
                                      |
                            HuggingFace Embeddings
```

### Conversation Workflow

1. The user submits a message through the React interface.
2. The frontend sends the message and conversation ID to FastAPI.
3. FastAPI passes the message to the LangGraph agent.
4. The agent retrieves relevant document context when applicable.
5. The Groq LLM processes the message and determines whether tools are required.
6. LangGraph executes the appropriate tools.
7. The generated response is streamed back to the frontend.
8. The frontend progressively displays the response.

### RAG Workflow

1. The user selects a PDF document.
2. The backend validates and stores the uploaded file.
3. PyPDFLoader extracts the document content.
4. RecursiveCharacterTextSplitter divides the content into chunks.
5. HuggingFace generates vector embeddings.
6. ChromaDB stores the chunks and associated metadata.
7. When the user asks a question, relevant chunks are retrieved.
8. Retrieved context is passed to the LLM to generate a document-grounded response.

---

## Project Structure

The project is organized into separate frontend and backend applications.

```text
langgraph-ai-chatbot/
│
├── app/
│   ├── api.py
│   ├── models.py
│   └── rag/
│       ├── ingest.py
│       └── retriever.py
│
├── data/
│   └── uploads/
│
├── chroma_db/
│
├── frontend/
│   ├── public/
│   │   └── favicon.png
│   │
│   ├── src/
│   │   ├── assets/
│   │   │   └── chatbot-logo.png
│   │   │
│   │   ├── components/
│   │   │   ├── Sidebar.tsx
│   │   │   ├── ChatWindow.tsx
│   │   │   ├── ChatInput.tsx
│   │   │   └── MessageBubble.tsx
│   │   │
│   │   ├── services/
│   │   │   └── chatService.ts
│   │   │
│   │   ├── types/
│   │   │   └── chat.ts
│   │   │
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── main.tsx
│   │
│   └── package.json
│
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

_Note: This illustrates the known project organization. Adjust filenames and paths if your latest source differs._

---

## Getting Started

### Prerequisites

Install the following before running the application:

- Python 3.10 or later (use a version supported by your installed dependencies).
- Node.js and npm.
- A Groq API key.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd langgraph-ai-chatbot
```

### 2. Backend Setup

Create a Python virtual environment:

```bash
python3 -m venv .venv
```

Activate the environment.

**macOS / Linux**

```bash
source .venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a `.env` file in the backend project's root directory.

```env
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

Replace the placeholder with your actual Groq API key.

**Important:** Never commit `.env` or expose API keys in your source code.

### 4. Run the Backend

From the directory containing `app/api.py`, run:

```bash
uvicorn app.api:app --reload --port 8000
```

The backend should be available at:

```text
http://localhost:8000
```

FastAPI interactive API documentation:

```text
http://localhost:8000/docs
```

### 5. Frontend Setup

Open another terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

The frontend should be available at:

```text
http://localhost:5173
```

---

## API Endpoints

The following endpoints are part of the discussed backend implementation.

| Method | Endpoint                                     | Description                         |
| ------ | -------------------------------------------- | ----------------------------------- |
| POST   | `/chat/stream`                               | Stream AI responses                 |
| POST   | `/conversations/{thread_id}/files`           | Upload a PDF                        |
| DELETE | `/conversations/{thread_id}/files/{file_id}` | Delete a PDF and its indexed chunks |

### Streaming Chat

Example request:

```json
{
  "message": "Explain Docker",
  "thread_id": "your-conversation-uuid"
}
```

The endpoint streams events using Server-Sent Events.

Example event formats:

```text
data: {"type":"token","content":"Docker"}

data: {"type":"token","content":" is a containerization platform."}

data: {"type":"done"}
```

### PDF Upload

The upload endpoint accepts a multipart form-data request containing a PDF file.

The backend validates the file, stores it, processes its contents, and indexes its chunks in ChromaDB.

The upload response includes information such as:

- `file_id`
- `filename`
- `thread_id`
- `chunks_indexed`
- `status`

---

## RAG Configuration

The document retrieval pipeline uses the following configuration:

| Configuration   | Value                                    |
| --------------- | ---------------------------------------- |
| PDF Loader      | PyPDFLoader                              |
| Text Splitter   | RecursiveCharacterTextSplitter           |
| Chunk Size      | 1000                                     |
| Chunk Overlap   | 200                                      |
| Embedding Model | `sentence-transformers/all-MiniLM-L6-v2` |
| Vector Database | ChromaDB                                 |
| Collection      | `resume_documents`                       |
| Retrieval Count | 4 chunks                                 |

Uploaded document metadata includes:

- `thread_id`
- `file_id`

This metadata is used to scope document retrieval and support document deletion.

---

## Conversation Memory

The application uses LangGraph checkpointing with `InMemorySaver` and thread-based conversation identifiers.

Each conversation is associated with a unique `thread_id`.

The frontend stores conversation history in browser localStorage.

**Current limitation:** In-memory LangGraph checkpoints are not persistent across backend restarts. Persistent database-backed checkpointing is a planned improvement.

---

## Security and Configuration

Before deploying or publishing the project:

- Keep API keys in environment variables.
- Never commit `.env`.
- Exclude `.venv`, `node_modules`, generated uploads, and local vector database files when appropriate.
- Validate uploaded file types and sizes.
- Validate conversation and document ownership when authentication is implemented.
- Configure CORS for the intended frontend origin.
- Avoid exposing sensitive backend error messages to users.

---

## Future Improvements

The following are planned improvements, not claims about existing functionality.

- [ ] PostgreSQL-backed LangGraph checkpointing.
- [ ] User authentication and authorization.
- [ ] Persistent conversation history.
- [ ] Improved document retrieval and reranking.
- [ ] Support for additional document formats.
- [ ] Multiple document uploads.
- [ ] Document processing progress indicators.
- [ ] Automated backend and frontend tests.
- [ ] Docker and Docker Compose setup.
- [ ] Production deployment.
- [ ] Logging, monitoring, and observability.
- [ ] Improved error recovery for streaming responses.

---

## Learning Objectives

This project explores practical implementation of:

- AI agents and agent orchestration.
- LangGraph state management and tool execution.
- LLM integration using Groq.
- Retrieval-Augmented Generation.
- Vector databases and semantic search.
- Document parsing and embedding generation.
- Real-time AI response streaming.
- Full-stack AI application development.

## License

Add your preferred open-source license before distributing this project.

---

**Built with Python, LangGraph, Groq, FastAPI, React, TypeScript, and ChromaDB.**
