export type MessageRole = "user" | "assistant";

export interface UploadedFile {
  file_id: string;
  filename: string;
  thread_id: string;
  chunks_indexed: number;
  status: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  attachment?: UploadedFile;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  files: UploadedFile[];
  updatedAt: string;
}
