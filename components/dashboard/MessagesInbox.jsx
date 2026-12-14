"use client";

import { useEffect, useState } from "react";
import { Loader2, MessageSquare, Plus, Search, Send } from "lucide-react";

export default function MessagesInbox({ theme, role }) {
  const dark = theme === "dark";
  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState("");
  const [messages, setMessages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [queryText, setQueryText] = useState("");
  const [draft, setDraft] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [selectedContact, setSelectedContact] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const text = dark ? "text-white" : "text-[#0A1A0A]";
  const muted = dark ? "text-white/55" : "text-black/55";
  const card = dark ? "bg-[#0F110F] border-white/10" : "bg-white border-black/10";
  const inner = dark ? "bg-white/[0.03] border-white/10" : "bg-black/[0.02] border-black/10";
  const input = dark ? "bg-white/5 border-white/10 text-white" : "bg-white border-black/10 text-black";

  const loadConversations = async () => {
    const response = await fetch("/api/messages");
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load your inbox.");
    setConversations(data.conversations || []);
  };
  const loadMessages = async (conversationId) => {
    const response = await fetch(`/api/messages?conversationId=${encodeURIComponent(conversationId)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Could not load the conversation.");
    setMessages(data.messages || []);
  };
  useEffect(() => { loadConversations().catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);

  useEffect(() => {
    if (queryText.trim().length < 2) { setContacts([]); return; }
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/messages/contacts?q=${encodeURIComponent(queryText.trim())}&role=${encodeURIComponent(role || "")}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Could not search contacts.");
        setContacts(data.contacts || []);
      } catch (e) { setError(e.message); }
    }, 250);
    return () => clearTimeout(timer);
  }, [queryText]);

  useEffect(() => {
    if (activeId) loadMessages(activeId).catch((e) => setError(e.message));
  }, [activeId]);

  const send = async (event) => {
    event.preventDefault();
    if (!draft.trim()) return;
    setBusy(true); setError("");
    try {
      const payload = { body: draft.trim(), ...(activeId ? { conversationId: activeId } : { recipientUserId: selectedContact?.user_id, subject: newSubject }) };
      const response = await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Message could not be sent.");
      setDraft(""); setSelectedContact(null); setQueryText(""); setContacts([]); setNewSubject("");
      await loadConversations();
      setActiveId(data.message.conversation_id);
      await loadMessages(data.message.conversation_id);
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const startNew = () => { setActiveId(""); setMessages([]); setSelectedContact(null); setQueryText(""); setError(""); };

  return <section className={`rounded-3xl border p-5 sm:p-7 ${card}`}>
    <div className="mb-5"><h2 className={`text-lg font-black ${text}`}>Messages</h2><p className={`mt-1 text-xs ${muted}`}>Contact athletes, scouts, coaches, and academy staff.</p></div>
    {error && <p role="alert" className="mb-4 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-400">{error}</p>}
    <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className={`rounded-2xl border p-3 ${inner}`}>
        <button onClick={startNew} type="button" className="mb-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1DB954] px-3 py-2.5 text-xs font-black text-black"><Plus size={14} />New message</button>
        {loading ? <Loader2 className="mx-auto my-6 animate-spin text-[#1DB954]" size={18} /> : conversations.length === 0 ? <p className={`px-2 py-6 text-center text-xs ${muted}`}>Your inbox is empty.</p> : <div className="max-h-[480px] space-y-1 overflow-y-auto">{conversations.map((conversation) => <button key={conversation.conversation_id} type="button" onClick={() => { setSelectedContact(null); setActiveId(conversation.conversation_id); setError(""); }} className={`w-full rounded-xl p-3 text-left ${activeId === conversation.conversation_id ? "bg-[#1DB954]/15" : "hover:bg-white/5"}`}>
          <span className={`block truncate text-xs font-bold ${text}`}>{conversation.other_name}{conversation.unread_count > 0 && <span className="ml-2 rounded-full bg-[#1DB954] px-1.5 py-0.5 text-[9px] text-black">{conversation.unread_count}</span>}</span>
          <span className={`mt-1 block truncate text-[11px] ${muted}`}>{conversation.last_message || conversation.subject || "No messages yet"}</span>
        </button>)}</div>}
      </aside>

      <div className={`flex min-h-[420px] flex-col rounded-2xl border p-4 ${inner}`}>
        {!activeId && <div className="mb-4 space-y-3">
          <label className={`block text-xs font-bold ${text}`}>Find a contact<input value={queryText} onChange={(e) => { setQueryText(e.target.value); setSelectedContact(null); }} placeholder="Search by name" className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm ${input}`} /></label>
          {contacts.length > 0 && <div className="max-h-36 overflow-y-auto rounded-xl border border-white/10">{contacts.map((contact) => <button key={contact.user_id} type="button" onClick={() => { setSelectedContact(contact); setContacts([]); }} className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-[#1DB954]/10"><span className={`text-xs font-bold ${text}`}>{contact.full_name}</span><span className={`text-[10px] capitalize ${muted}`}>{contact.role.replaceAll("_", " ")}{contact.organization_name ? ` · ${contact.organization_name}` : ""}</span></button>)}</div>}
          {selectedContact && <div className="rounded-xl bg-[#1DB954]/10 px-3 py-2 text-xs text-[#1DB954]">To: {selectedContact.full_name}</div>}
          {!selectedContact && queryText.length >= 2 && contacts.length === 0 && <p className={`text-[11px] ${muted}`}><Search size={12} className="mr-1 inline" />No matching contacts.</p>}
          {selectedContact && <input value={newSubject} onChange={(e) => setNewSubject(e.target.value)} maxLength={200} placeholder="Subject (optional)" className={`w-full rounded-xl border px-3 py-2 text-sm ${input}`} />}
        </div>}
        {activeId ? <div className="mb-3 flex items-center gap-2 border-b border-white/10 pb-3"><MessageSquare size={15} className="text-[#1DB954]" /><span className={`text-xs font-bold ${text}`}>{conversations.find((c) => c.conversation_id === activeId)?.other_name || "Conversation"}</span></div> : !selectedContact && <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center"><MessageSquare className="text-[#1DB954]/50" size={28} /><p className={`text-xs ${muted}`}>Choose a contact to start a conversation.</p></div>}
        {activeId && <div className="mb-3 flex-1 space-y-3 overflow-y-auto">{messages.map((message) => <article key={message.message_id} className={`max-w-[90%] rounded-2xl border p-3 ${message.is_own ? "ml-auto border-[#1DB954]/20 bg-[#1DB954]/5" : card}`}>
          <p className={`mb-1 text-[10px] font-bold text-[#1DB954]`}>{message.sender_name} · {new Date(message.sent_at).toLocaleString()}</p><p className={`whitespace-pre-wrap break-words text-xs ${text}`}>{message.body}</p>
        </article>)}</div>}
        <form onSubmit={send} className="mt-auto flex items-end gap-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={10000} rows={2} disabled={!activeId && !selectedContact} placeholder={activeId || selectedContact ? "Write a message…" : "Select a recipient to write a message"} className={`min-w-0 flex-1 resize-y rounded-xl border px-3 py-2.5 text-sm ${input} disabled:opacity-50`} />
          <button type="submit" disabled={busy || !draft.trim() || (!activeId && !selectedContact)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#1DB954] px-3 text-xs font-black text-black disabled:opacity-40"><Send size={14} /><span className="hidden sm:inline">Send</span></button>
        </form>
      </div>
    </div>
  </section>;
}
