import { useMemo, useState } from "react";
import {
  MessageSquare,
  Plus,
  Search,
  MoreHorizontal,
  Bot,
  CpuAi,
} from "lucide-react";
import type { Conversation } from "../types/chat";

interface SidebarProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
}

export default function Sidebar({
  conversations,
  activeConversationId,
  onNewChat,
  onSelectConversation,
}: SidebarProps) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () =>
      conversations.filter((item) =>
        item.title.toLowerCase().includes(query.toLowerCase()),
      ),
    [conversations, query],
  );

  return (
    <aside className="flex h-full w-full flex-col border-r border-slate-200/80 bg-[#f9f9f9] px-3 py-3">
      <div className="mb-5 flex items-center justify-between px-2 py-1">
        <div className="flex items-center gap-2.5">
          <div className="brand-mark">
            <CpuAi size={22} />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-slate-800">
            AI Assistant
          </span>
        </div>
        <span className="rounded-full bg-white px-2 py-1 text-[10px] font-medium text-slate-400 ring-1 ring-slate-200">
          BETA
        </span>
      </div>

      <button onClick={onNewChat} className="new-chat-button">
        <Plus size={17} />
        <span>New chat</span>
      </button>

      <label className="search-field mt-4">
        <Search size={15} className="shrink-0 text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search chats"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            className="text-xs text-slate-400"
          >
            Clear
          </button>
        )}
      </label>

      <div className="mt-6 mb-2 px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
        Your conversations
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="px-2 py-4 text-xs leading-5 text-slate-400">
            {query
              ? "No matching conversations."
              : "Your chats will appear here."}
          </p>
        ) : (
          filtered.map((conversation) => (
            <button
              key={conversation.id}
              onClick={() => onSelectConversation(conversation.id)}
              className={`conversation-item group ${activeConversationId === conversation.id ? "conversation-item-active" : ""}`}
            >
              <MessageSquare size={16} className="shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 truncate">
                {conversation.title || "New chat"}
              </span>
              <MoreHorizontal
                size={16}
                className="shrink-0 text-slate-300 opacity-0 transition group-hover:opacity-100"
              />
            </button>
          ))
        )}
      </div>

      <div className="mt-3 border-t border-slate-200/80 px-2 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="profile-avatar">AI</div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-700">
              Personal workspace
            </p>
            <p className="text-[11px] text-slate-400">Powered by LangGraph</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
