


from fastapi import FastAPI , HTTPException
from fastapi.middleware.cors import CORSMiddleware
from langchain_core.messages import HumanMessage
from pydantic import BaseModel
from app.graph import graph
from pathlib import Path
from uuid import UUID, uuid4
from fastapi import UploadFile, File
from starlette.concurrency import run_in_threadpool
from app.rag.retriever import ingest_uploaded_pdf
from app.rag.retriever import delete_uploaded_document
from fastapi.responses import StreamingResponse
import json

# Create FastAPI application
app = FastAPI(
    title="LangGraph AI Chatbot API",
    description="API for interacting with our LangGraph AI chatbot",
    version="1.0.0",
)


# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = Path("data/uploads")
MAX_PDF_SIZE = 10 * 1024 * 1024  # 10 MB

class ChatRequest(BaseModel):
    message: str
    thread_id:str="default-session"

class ChatResponse(BaseModel):
    response: str
    thread_id:str



@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.post("/chat",response_model=ChatResponse)
def chat(request:ChatRequest):

    try:
        config={
            "configurable":{
                "thread_id":request.thread_id,
            }
        }

        result=graph.invoke({
            "messages":[
                HumanMessage(content=request.message)
            ]
        }, config=config)

        ai_response = result["messages"][-1].content

        return ChatResponse(
            response=ai_response,
            thread_id=request.thread_id,
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@app.post("/conversations/{thread_id}/files")
async def upload_pdf(
    thread_id: str,
    file: UploadFile = File(...),
):
    # Validate conversation ID
    try:
        thread_id = str(UUID(thread_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid conversation ID.",
        )

    # Validate file extension
    original_filename = Path(file.filename or "").name

    if not original_filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported.",
        )

    # Read and validate file size
    content = await file.read(MAX_PDF_SIZE + 1)

    if len(content) > MAX_PDF_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF size must not exceed 10 MB.",
        )

    # Check PDF file signature
    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid PDF.",
        )

    file_id = str(uuid4())

    # Create a separate directory for each conversation
    conversation_dir = UPLOAD_DIR / thread_id
    conversation_dir.mkdir(parents=True, exist_ok=True)

    # Use a generated filename instead of trusting the uploaded filename
    saved_path = conversation_dir / f"{file_id}.pdf"
    saved_path.write_bytes(content)

    try:
        # Run PDF processing outside the async event loop
        chunk_count = await run_in_threadpool(
            ingest_uploaded_pdf,
            str(saved_path),
            thread_id,
            file_id,
        )

        return {
            "file_id": file_id,
            "filename": original_filename,
            "thread_id": thread_id,
            "chunks_indexed": chunk_count,
            "status": "success",
        }

    except Exception as error:
        saved_path.unlink(missing_ok=True)

        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {str(error)}",
        ) from error

    finally:
        await file.close()



@app.delete("/conversations/{thread_id}/files/{file_id}")
async def delete_pdf(thread_id: str, file_id: str):

    try:
        thread_id = str(UUID(thread_id))
        file_id = str(UUID(file_id))
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail="Invalid conversation or file ID.",
        )

    file_path = (
        UPLOAD_DIR / thread_id / f"{file_id}.pdf"
    )

    if not file_path.exists():
        raise HTTPException(
            status_code=404,
            detail="Uploaded PDF not found.",
        )

    try:
        await run_in_threadpool(
            delete_uploaded_document,
            thread_id,
            file_id,
        )

        file_path.unlink()

        return {
            "file_id": file_id,
            "status": "deleted",
            "message": "PDF and indexed content deleted successfully.",
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"PDF deletion failed: {error}",
        ) from error


    
@app.post("/chat/stream")
async def stream_chat(request: ChatRequest):

    async def generate():
        try:
            config = {
                "configurable": {
                    "thread_id": request.thread_id,
                }
            }

            async for message_chunk, metadata in graph.astream(
                {
                    "messages": [
                        HumanMessage(content=request.message)
                    ]
                },
                config=config,
                stream_mode="messages",
            ):
                # Only stream output from the agent node.
                if metadata.get("langgraph_node") != "agent":
                    continue

                # Ignore tool-call chunks and empty content.
                content = message_chunk.content

                if isinstance(content, str) and content:
                    payload = json.dumps({
                        "type": "token",
                        "content": content,
                    })

                    yield f"data: {payload}\n\n"

            # Tell the frontend that generation is complete.
            yield 'data: {"type": "done"}\n\n'

        except Exception as error:
            print("STREAMING ERROR:", error)

            payload = json.dumps({
                "type": "error",
                "message": str(error),
            })

            yield f"data: {payload}\n\n"

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )



    