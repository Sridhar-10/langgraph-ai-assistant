import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import Sidebar from "./components/Sidebar";
import ChatWindow from "./components/ChatWindow";
import type { ChatMessage, Conversation } from "./types/chat";
import { uploadPDF, deleteUploadedPDF, streamMessage } from "./services/chatService";

const STORAGE_KEY = "langgraph-chat-conversations";

function App() {
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved) as Conversation[];
      return parsed.map((conversation) => ({
        ...conversation,
        files: conversation.files ?? [],
        messages: (conversation.messages ?? []).map((message) => ({
          ...message,
          attachment: message.attachment,
        })),
      }));
    } catch {
      return [];
    }
  });

  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removingFileId, setRemovingFileId] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const activeConversation = conversations.find((item) => item.id === activeConversationId);
  const messages = activeConversation?.messages ?? [];

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  const handleNewChat = () => {
    setActiveConversationId(null);
    setSelectedFile(null);
    setError(null);
    setMobileSidebarOpen(false);
  };

  const handleSelectConversation = (id: string) => {
    setActiveConversationId(id);
    setSelectedFile(null);
    setError(null);
    setMobileSidebarOpen(false);
  };

  const updateConversation = (
    conversationId: string,
    updater: (conversation: Conversation) => Conversation,
  ) => {
    setConversations((previous) =>
      previous.map((item) => item.id === conversationId ? updater(item) : item),
    );
  };

  const createConversation = (id: string, title: string) => {
    const conversation: Conversation = {
      id,
      title: title.trim().slice(0, 48) || "New chat",
      messages: [],
      files: [],
      updatedAt: new Date().toISOString(),
    };
    setConversations((previous) => [conversation, ...previous]);
    setActiveConversationId(id);
  };

  const handleRemoveFile = async (fileId: string) => {
    if (!activeConversationId || removingFileId) return;
    setRemovingFileId(fileId);
    setError(null);
    try {
      await deleteUploadedPDF(activeConversationId, fileId);
      updateConversation(activeConversationId, (conversation) => ({
        ...conversation,
        files: conversation.files.filter((file) => file.file_id !== fileId),
        messages: conversation.messages.filter((message) => message.attachment?.file_id !== fileId),
        updatedAt: new Date().toISOString(),
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to remove uploaded PDF.");
    } finally {
      setRemovingFileId(null);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (isLoading) return;
    const conversationId = activeConversationId ?? crypto.randomUUID();
    setIsLoading(true);
    setError(null);

    try {
      let uploadedFile = null;
      if (selectedFile) {
        setIsUploading(true);
        uploadedFile = await uploadPDF(selectedFile, conversationId);
        setSelectedFile(null);
        setIsUploading(false);
      }

      if (!activeConversationId) createConversation(conversationId, content);

      const userMessage: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        attachment: uploadedFile ?? undefined,
        createdAt: new Date().toISOString(),
      };

      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, userMessage],
        files: uploadedFile ? [...conversation.files, uploadedFile] : conversation.files,
        updatedAt: new Date().toISOString(),
      }));

      const assistantMessageId = crypto.randomUUID();
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: new Date().toISOString(),
      };

      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, assistantMessage],
        updatedAt: new Date().toISOString(),
      }));

      await streamMessage(content, conversationId, (token) => {
        updateConversation(conversationId, (conversation) => ({
          ...conversation,
          messages: conversation.messages.map((message) =>
            message.id === assistantMessageId
              ? { ...message, content: message.content + token }
              : message,
          ),
          updatedAt: new Date().toISOString(),
        }));
      });
    } catch (err) {
      console.error("Chat streaming error:", err);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setIsUploading(false);
      setIsLoading(false);
    }
  };

  return (
    <div className="app-shell flex h-dvh overflow-hidden bg-white text-slate-900">
      {mobileSidebarOpen && (
        <button
          aria-label="Close sidebar overlay"
          className="fixed inset-0 z-30 bg-slate-950/25 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}
      <aside className={`sidebar-mobile fixed inset-y-0 left-0 z-40 w-[min(84vw,290px)] transition-transform duration-300 md:static md:w-[260px] md:translate-x-0 ${mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <Sidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
        />
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="flex h-14 shrink-0 items-center border-b border-slate-100 px-4 md:hidden">
          <button onClick={() => setMobileSidebarOpen(true)} className="icon-button mr-3" aria-label="Open sidebar">
            <Menu size={19} />
          </button>
          <span className="text-sm font-semibold">ChatGPT-style Assistant</span>
        </div>
        <ChatWindow
          messages={messages}
          onSend={handleSendMessage}
          selectedFile={selectedFile}
          onSelectFile={setSelectedFile}
          onRemoveSelectedFile={() => setSelectedFile(null)}
          isLoading={isLoading}
          isUploading={isUploading}
          onRemoveFile={handleRemoveFile}
          removingFileId={removingFileId}
          error={error}
        />
      </div>
    </div>
  );
}

export default App;
