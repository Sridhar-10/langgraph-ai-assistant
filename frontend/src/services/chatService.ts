const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

interface ChatRequest {
  message: string;
  thread_id: string;
}

interface ChatResponse {
  response: string;
  thread_id: string;
}

export interface UploadResponse {
  file_id: string;
  filename: string;
  thread_id: string;
  chunks_indexed: number;
  status: string;
}

export interface StreamEvent {
  type: "token" | "done" | "error";
  content?: string;
  message?: string;
}

export async function sendMessage(
  message: string,
  threadId: string,
): Promise<ChatResponse> {
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      thread_id: threadId,
    } satisfies ChatRequest),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || `API request failed: ${response.status}`,
    );
  }

  return response.json() as Promise<ChatResponse>;
}

export async function uploadPDF(
  file: File,
  threadId: string,
): Promise<UploadResponse> {
  const formData = new FormData();

  formData.append("file", file);

  const response = await fetch(
    `${API_BASE_URL}/conversations/${threadId}/files`,
    {
      method: "POST",
      body: formData,
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(errorData?.detail || `Upload failed: ${response.status}`);
  }

  return response.json() as Promise<UploadResponse>;
}

export async function deleteUploadedPDF(
  threadId: string,
  fileId: string,
): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/conversations/${threadId}/files/${fileId}`,
    {
      method: "DELETE",
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(errorData?.detail || "Failed to delete uploaded PDF.");
  }
}

export async function streamMessage(
  message: string,
  threadId: string,
  onToken: (token: string) => void,
): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify({
      message,
      thread_id: threadId,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.detail || `Streaming request failed: ${response.status}`,
    );
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this response.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let completed = false;

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);
      buffer = events.pop() ?? "";

      for (const event of events) {
        const data = event
          .split(/\r?\n/)
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim())
          .join("\n");

        if (!data) continue;

        const parsed = JSON.parse(data) as StreamEvent;

        if (parsed.type === "token" && parsed.content) {
          onToken(parsed.content);
        }

        if (parsed.type === "error") {
          throw new Error(parsed.message || "Streaming failed.");
        }

        if (parsed.type === "done") {
          completed = true;
          return;
        }
      }
    }

    // Process any final event left in the buffer.
    if (buffer.trim()) {
      const data = buffer
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");

      if (data) {
        const parsed = JSON.parse(data) as StreamEvent;

        if (parsed.type === "token" && parsed.content) {
          onToken(parsed.content);
        }

        if (parsed.type === "error") {
          throw new Error(parsed.message || "Streaming failed.");
        }

        if (parsed.type === "done") {
          completed = true;
        }
      }
    }

    if (!completed) {
      throw new Error("The streaming connection ended unexpectedly.");
    }
  } finally {
    reader.releaseLock();
  }
}
