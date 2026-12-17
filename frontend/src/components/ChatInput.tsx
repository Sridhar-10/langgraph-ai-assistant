import { useRef, useState, useEffect } from "react";
import type { ChangeEvent, KeyboardEvent } from "react";
import { ArrowUp, Paperclip, FileText, X, Square } from "lucide-react";

interface ChatInputProps {
  onSend: (message: string) => Promise<void>;
  selectedFile: File | null;
  onSelectFile: (file: File) => void;
  onRemoveSelectedFile: () => void;
  disabled?: boolean;
}

export default function ChatInput({ onSend, selectedFile, onSelectFile, onRemoveSelectedFile, disabled = false }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [message]);

  const handleSend = async () => {
    const trimmed = message.trim();
    if ((!trimmed && !selectedFile) || disabled) return;
    if (!trimmed && selectedFile) {
      setMessage("Please analyse the attached PDF.");
      await onSend("Please analyse the attached PDF.");
      setMessage("");
      return;
    }
    setMessage("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    await onSend(trimmed);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      window.alert("Only PDF files are supported.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      window.alert("PDF size must not exceed 10 MB.");
      return;
    }
    onSelectFile(file);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[760px]">
      <div className="composer-shell">
        {selectedFile && (
          <div className="mb-3 flex w-fit max-w-full items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 animate-fade-up">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-red-500"><FileText size={19} /></div>
            <div className="min-w-0">
              <p className="max-w-[220px] truncate text-xs font-medium text-slate-700">{selectedFile.name}</p>
              <p className="text-[10px] text-slate-400">{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB · Ready to upload</p>
            </div>
            <button type="button" onClick={onRemoveSelectedFile} disabled={disabled} className="icon-button-small" title="Remove attachment"><X size={15} /></button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <input ref={fileInputRef} type="file" accept=".pdf,application/pdf" onChange={handleFileChange} className="hidden" />
          <button type="button" onClick={() => fileInputRef.current?.click()} disabled={disabled} className="composer-icon-button" title="Attach PDF" aria-label="Attach PDF">
            <Paperclip size={19} />
          </button>
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Message AI Assistant"
            rows={1}
            disabled={disabled}
            className="composer-textarea"
          />
          <button onClick={() => void handleSend()} disabled={(!message.trim() && !selectedFile) || disabled} className="send-button" title="Send message" aria-label="Send message">
            {disabled ? <span className="loading-spinner send-spinner" /> : <ArrowUp size={19} strokeWidth={2.5} />}
          </button>
        </div>
      </div>
    </div>
  );
}
