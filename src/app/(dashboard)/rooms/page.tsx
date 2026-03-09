'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPost } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Room {
  _id: string; name: string; description?: string; type: string;
  members: User[]; createdBy: User; lastMessageAt?: string; createdAt: string;
}

export default function RoomsPage() {
  const { user } = useAuth();
  const { data: rooms, loading, refetch } = useApi<Room[]>('/api/rooms');
  const { data: allUsers } = useApi<User[]>('/api/users');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', type: 'private' as string, members: [] as string[] });
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const result = await apiPost('/api/rooms', form);
    if (result.success) {
      setShowCreate(false);
      setForm({ name: '', description: '', type: 'private', members: [] });
      refetch();
    }
    setCreating(false);
  };

  const toggleMember = (id: string) => {
    setForm((prev) => ({
      ...prev,
      members: prev.members.includes(id) ? prev.members.filter((m) => m !== id) : [...prev.members, id],
    }));
  };

  const roomTypeIcons: Record<string, React.ReactNode> = {
    general: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>,
    project: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
    department: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>,
    private: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>,
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
            Rooms
          </h1>
          <p className="text-surface-400 mt-1">Private spaces for team discussions and idea tracking</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:shadow-lg hover:shadow-brand-500/25 transition-all active:scale-[0.97]"
          style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Room
        </button>
      </div>

      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-20 bg-white rounded-2xl animate-pulse" />)}
        </div>
      )}

      {!loading && (!rooms || rooms.length === 0) && (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-brand-50 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4c6ef5" strokeWidth="1.5">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-surface-800 mb-2">No rooms yet</h3>
          <p className="text-surface-400 mb-6">Create a room to start collaborating with your team</p>
          <button onClick={() => setShowCreate(true)} className="px-6 py-3 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
            Create Room
          </button>
        </div>
      )}

      {rooms && rooms.length > 0 && (
        <div className="space-y-3 stagger-children">
          {rooms.map((room) => (
            <Link
              key={room._id}
              href={`/rooms/${room._id}`}
              className="group flex items-center gap-4 bg-white rounded-2xl border border-surface-200 p-5 hover:shadow-lg hover:border-surface-300 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-brand-50 flex items-center justify-center text-brand-600 group-hover:bg-brand-100 transition-colors">
                {roomTypeIcons[room.type]}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-surface-800 group-hover:text-brand-700 transition-colors">{room.name}</h3>
                {room.description && <p className="text-sm text-surface-400 truncate">{room.description}</p>}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  {room.members.slice(0, 4).map((m) => (
                    <div key={m._id} className="w-7 h-7 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-brand-700">
                      {m.name.charAt(0)}
                    </div>
                  ))}
                </div>
                <span className="text-xs text-surface-400 capitalize px-2 py-1 bg-surface-50 rounded-lg">{room.type}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-surface-300 group-hover:text-surface-500 transition-colors">
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Room">
        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Room Name</label>
            <input
              type="text" value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Menu Planning, Marketing Ideas..."
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What's this room for?"
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Type</label>
            <div className="grid grid-cols-2 gap-2">
              {['private', 'general', 'project', 'department'].map((t) => (
                <button
                  key={t} type="button"
                  onClick={() => setForm({ ...form, type: t })}
                  className={`px-4 py-2.5 rounded-xl text-sm font-medium capitalize transition-all ${
                    form.type === t ? 'bg-brand-500 text-white' : 'bg-surface-50 text-surface-600 hover:bg-surface-100'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Invite Members</label>
            <div className="space-y-2">
              {allUsers?.filter((u) => u._id !== user?.id).map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    form.members.includes(u._id) ? 'border-brand-300 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <input type="checkbox" checked={form.members.includes(u._id)} onChange={() => toggleMember(u._id)} className="sr-only" />
                  <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">
                    {u.name.charAt(0)}
                  </div>
                  <span className="text-sm font-medium text-surface-800">{u.name}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600">
              Cancel
            </button>
            <button type="submit" disabled={creating || !form.name} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
              {creating ? 'Creating...' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
