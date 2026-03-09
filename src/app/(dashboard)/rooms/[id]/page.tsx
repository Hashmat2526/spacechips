'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPost } from '@/hooks/useApi';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Message {
  _id: string; content: string; type: string;
  sender: User; createdAt: string;
  attachments: { originalName: string; path: string; }[];
}
interface Room { _id: string; name: string; description?: string; type: string; members: User[]; createdBy: User; }

export default function RoomPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: room, loading: roomLoading } = useApi<Room>(`/api/rooms/${id}`);
  const [messages, setMessages] = useState<Message[]>([]);
  const [msgLoading, setMsgLoading] = useState(true);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval>>();

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${id}/messages`);
      const data = await res.json();
      if (data.success) setMessages(data.data);
    } catch { /* ignore */ }
    setMsgLoading(false);
  }, [id]);

  useEffect(() => {
    setMessages([]);
    setMsgLoading(true);
    fetchMessages();
    pollRef.current = setInterval(fetchMessages, 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim() || sending) return;
    setSending(true);
    const result = await apiPost(`/api/rooms/${id}/messages`, { content: newMessage.trim() });
    if (result.success) {
      setNewMessage('');
      fetchMessages();
    }
    setSending(false);
  };

  const groupMessages = (msgs: Message[]) => {
    const groups: { date: string; messages: Message[] }[] = [];
    let currentDate = '';
    for (const msg of msgs) {
      const date = new Date(msg.createdAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
      if (date !== currentDate) {
        currentDate = date;
        groups.push({ date, messages: [] });
      }
      groups[groups.length - 1].messages.push(msg);
    }
    return groups;
  };

  if (roomLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!room) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-surface-400 mb-4">Room not found or you don&apos;t have access</p>
          <button onClick={() => router.push('/rooms')} className="text-brand-600 text-sm font-medium">Back to Rooms</button>
        </div>
      </div>
    );
  }

  const grouped = groupMessages(messages);

  return (
    <div className="h-screen flex flex-col">
      {/* Room header */}
      <div className="flex items-center gap-4 px-6 py-4 bg-white border-b border-surface-200">
        <button onClick={() => router.push('/rooms')} className="text-surface-400 hover:text-surface-600 transition-colors">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <div className="w-10 h-10 rounded-xl bg-brand-100 flex items-center justify-center text-brand-600">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
        <div className="flex-1">
          <h2 className="font-bold text-surface-800" style={{ fontFamily: 'var(--font-display)' }}>{room.name}</h2>
          <p className="text-xs text-surface-400">{room.members.length} member{room.members.length !== 1 ? 's' : ''}{room.description && ` · ${room.description}`}</p>
        </div>
        <div className="flex -space-x-2">
          {room.members.slice(0, 5).map((m) => (
            <div key={m._id} className="w-8 h-8 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-xs font-bold text-brand-700" title={m.name}>{m.name.charAt(0)}</div>
          ))}
        </div>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-6 py-4" style={{ background: 'linear-gradient(180deg, #f8f9fc 0%, #f1f3f9 100%)' }}>
        {msgLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-brand-50 flex items-center justify-center mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#4c6ef5" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <h3 className="font-bold text-surface-800 mb-1">No messages yet</h3>
            <p className="text-sm text-surface-400">Be the first to start the conversation</p>
          </div>
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => (
              <div key={group.date}>
                <div className="flex items-center gap-3 my-4">
                  <div className="flex-1 h-px bg-surface-200" />
                  <span className="text-xs text-surface-400 font-medium">{group.date}</span>
                  <div className="flex-1 h-px bg-surface-200" />
                </div>
                <div className="space-y-3">
                  {group.messages.map((msg, idx) => {
                    const isMe = msg.sender._id === user?.id;
                    const prevMsg = idx > 0 ? group.messages[idx - 1] : null;
                    const sameSender = prevMsg?.sender._id === msg.sender._id;

                    return (
                      <div key={msg._id} className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : ''}`}>
                        {!sameSender ? (
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${isMe ? 'bg-brand-500 text-white' : 'bg-surface-200 text-surface-600'}`}>
                            {msg.sender.name.charAt(0)}
                          </div>
                        ) : (
                          <div className="w-8 flex-shrink-0" />
                        )}
                        <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                          {!sameSender && (
                            <span className={`text-xs font-semibold mb-1 block ${isMe ? 'text-right text-brand-600' : 'text-surface-600'}`}>{msg.sender.name}</span>
                          )}
                          <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${isMe ? 'bg-brand-500 text-white rounded-br-md' : 'bg-white border border-surface-200 text-surface-700 rounded-bl-md'}`}>
                            {msg.content}
                          </div>
                          <span className={`text-[10px] text-surface-400 mt-0.5 block ${isMe ? 'text-right' : ''}`}>
                            {new Date(msg.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Message input */}
      <div className="px-6 py-4 bg-white border-t border-surface-200">
        <div className="flex items-end gap-3">
          <textarea
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
            }}
            placeholder="Type a message... (Enter to send, Shift+Enter for new line)"
            rows={1}
            className="flex-1 px-4 py-3 rounded-xl border border-surface-200 text-sm outline-none focus:border-brand-500 resize-none max-h-32 overflow-y-auto"
            style={{ minHeight: '44px' }}
          />
          <button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            className="w-11 h-11 rounded-xl flex items-center justify-center text-white transition-all disabled:opacity-40 hover:shadow-lg active:scale-95"
            style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
