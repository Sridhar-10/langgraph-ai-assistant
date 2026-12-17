import { useState } from "react";
import { Check, Copy, FileText } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ChatMessage } from "../types/chat";

interface MessageBubbleProps {
  message: ChatMessage;
}

export default function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const [copied, setCopied] = useState(false);

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className={`message-row group ${isUser ? "message-user" : "message-assistant"} animate-message-in`}>
      <div className="message-body">
        {isUser ? (
          <div className="user-message-content">
            {message.attachment && (
              <div className="attachment-card attachment-card-user">
                <FileText size={21} className="shrink-0 text-red-500" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{message.attachment.filename}</p>
                  <p className="text-[11px] text-slate-400">PDF · {message.attachment.chunks_indexed} chunks indexed</p>
                </div>
                {/* Uploaded attachments are kept with the conversation; no delete action here. */}
              </div>
            )}
            {message.content && <p className="whitespace-pre-wrap text-[15px] leading-7 text-slate-800">{message.content}</p>}
          </div>
        ) : (
          <div className="assistant-message-content">
            {message.content ? (
              <div className="markdown-content">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.content}</ReactMarkdown>
              </div>
            ) : (
              <div className="assistant-thinking"><span /><span /><span /><small>Thinking</small></div>
            )}
            {message.content && (
              <div className="message-actions">
                <button onClick={copyMessage} className="action-button" title="Copy response">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  <span>{copied ? "Copied" : "Copy"}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
