import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import MessageBubble from "./MessageBubble";
import ChatInput from "./ChatInput";
import type { ChatMessage } from "../types/chat";

interface ChatWindowProps {
  messages: ChatMessage[];
  onSend: (message: string) => Promise<void>;
  selectedFile: File | null;
  onSelectFile: (file: File) => void;
  onRemoveSelectedFile: () => void;
  isLoading: boolean;
  isUploading: boolean;
  onRemoveFile: (fileId: string) => void;
  removingFileId: string | null;
  error: string | null;
}

export default function ChatWindow({
  messages,
  onSend,
  selectedFile,
  onSelectFile,
  onRemoveSelectedFile,
  isLoading,
  isUploading,
  error,
}: ChatWindowProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  return (
    <main className="relative flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white">
      <header className="z-10 flex h-[60px] shrink-0 items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-xl md:px-8">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-800">
            AI Conversation
          </h2>
          <p className="mt-0.5 hidden text-[11px] text-slate-400 sm:block">
            Ask questions, analyse PDFs and explore ideas
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.10)]" />
          Ready
        </div>
      </header>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div
          className={`conversation-content mx-auto w-full px-5 md:px-8 ${messages.length ? "py-8" : "flex min-h-full flex-col justify-center py-12"}`}
        >
          {messages.length === 0 ? (
            <div className="welcome-panel mx-auto w-full max-w-2xl text-center animate-fade-up">
              <div className="welcome-icon mx-auto mb-6">
                <Sparkles size={25} />
              </div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                Your AI workspace
              </p>
              <h1 className="text-3xl font-semibold tracking-[-0.04em] text-slate-900 sm:text-[38px]">
                What can I help with?
              </h1>
              <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-slate-500">
                Ask a question, work through an idea, or attach a PDF to explore
                your documents.
              </p>
              <div className="mt-9 grid gap-3 text-left sm:grid-cols-2">
                <div className="suggestion-card">
                  <span>✦</span>
                  <div>
                    <p>Understand a concept</p>
                    <small>Explain something step by step</small>
                  </div>
                </div>
                <div className="suggestion-card">
                  <span>⌁</span>
                  <div>
                    <p>Explore a document</p>
                    <small>Summarise or ask about a PDF</small>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[760px]">
              {messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
              {isLoading && messages[messages.length - 1]?.role === "user" && (
                <div className="assistant-thinking">
                  <span />
                  <span />
                  <span />{" "}
                  <small>
                    {isUploading ? "Uploading and processing PDF" : "Thinking"}
                  </small>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mx-auto mb-2 w-[min(760px,calc(100%-32px))] rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600 animate-fade-up">
          {error}
        </div>
      )}

      <div className="composer-dock shrink-0 px-4 pb-3 pt-2 md:px-8">
        <ChatInput
          onSend={onSend}
          selectedFile={selectedFile}
          onSelectFile={onSelectFile}
          onRemoveSelectedFile={onRemoveSelectedFile}
          disabled={isLoading || isUploading}
        />
        <p className="mt-2 text-center text-[10px] text-slate-400">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </main>
  );
}
