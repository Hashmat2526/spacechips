'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPost, apiPut } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Attendee { _id: string; user: User; status: string; }
interface Meeting {
  _id: string; title: string; description?: string; date: string; startTime: string; endTime: string;
  location?: string; meetingLink?: string; color: string; status: string;
  organizer: User; attendees: Attendee[];
  recurrence: { type: string; interval?: number; };
  project?: { _id: string; name: string; color: string; };
  createdAt: string;
}

const meetingColors = ['#4c6ef5', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4'];
const recurrenceOptions = [
  { value: 'none', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 weeks' },
  { value: 'monthly', label: 'Monthly' },
];

export default function MeetingsPage() {
  const { user } = useAuth();
  const { data: meetings, loading, refetch } = useApi<Meeting[]>('/api/meetings');
  const { data: allUsers } = useApi<User[]>('/api/users');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('upcoming');
  const [form, setForm] = useState({
    title: '', description: '', date: '', startTime: '10:00', endTime: '11:00',
    location: '', meetingLink: '', color: '#4c6ef5', agenda: '',
    recurrence: { type: 'none' as string, endAfter: 0 },
    attendees: [] as string[],
    reminderMinutes: [15],
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const result = await apiPost('/api/meetings', {
      ...form,
      recurrence: {
        ...form.recurrence,
        endAfter: form.recurrence.endAfter || (form.recurrence.type !== 'none' ? 12 : undefined),
      },
    });
    if (result.success) {
      setShowCreate(false);
      setForm({
        title: '', description: '', date: '', startTime: '10:00', endTime: '11:00',
        location: '', meetingLink: '', color: '#4c6ef5', agenda: '',
        recurrence: { type: 'none', endAfter: 0 },
        attendees: [], reminderMinutes: [15],
      });
      refetch();
    }
    setCreating(false);
  };

  const handleRSVP = async (meetingId: string, status: string) => {
    await apiPut(`/api/meetings/${meetingId}`, { _action: 'rsvp', status });
    refetch();
  };

  const toggleAttendee = (id: string) => {
    setForm((prev) => ({
      ...prev,
      attendees: prev.attendees.includes(id) ? prev.attendees.filter((a) => a !== id) : [...prev.attendees, id],
    }));
  };

  const now = new Date();
  const filteredMeetings = (meetings || []).filter((m) => {
    if (m.status === 'cancelled') return filter === 'all';
    const mDate = new Date(m.date);
    if (filter === 'upcoming') return mDate >= new Date(now.toDateString());
    if (filter === 'past') return mDate < new Date(now.toDateString());
    return true;
  });

  const grouped = filteredMeetings.reduce<Record<string, Meeting[]>>((acc, m) => {
    const dateKey = new Date(m.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(m);
    return acc;
  }, {});

  const getMyRSVP = (m: Meeting) => {
    return m.attendees.find((a) => a.user._id === user?.id)?.status || null;
  };

  const rsvpBadge = (status: string) => {
    const styles: Record<string, string> = {
      accepted: 'bg-emerald-100 text-emerald-700',
      declined: 'bg-red-100 text-red-700',
      tentative: 'bg-amber-100 text-amber-700',
      pending: 'bg-surface-100 text-surface-500',
    };
    return styles[status] || styles.pending;
  };

  const recurrenceLabel = (r: { type: string }) => {
    if (r.type === 'none') return null;
    return recurrenceOptions.find((o) => o.value === r.type)?.label || r.type;
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
            Meetings
          </h1>
          <p className="text-surface-400 mt-1">Schedule, track, and coordinate with your team</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:shadow-lg hover:shadow-brand-500/25 transition-all active:scale-[0.97]"
          style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          Schedule Meeting
        </button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6">
        {(['upcoming', 'past', 'all'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-medium capitalize transition-all ${
              filter === f ? 'bg-surface-900 text-white' : 'text-surface-500 hover:bg-surface-100'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => <div key={i} className="h-28 bg-white rounded-2xl animate-pulse" />)}
        </div>
      )}

      {/* Empty state */}
      {!loading && filteredMeetings.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-brand-50 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4c6ef5" strokeWidth="1.5">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
              <line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/>
              <line x1="3" y1="10" x2="21" y2="10"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-surface-800 mb-2">No {filter !== 'all' ? filter : ''} meetings</h3>
          <p className="text-surface-400 mb-6">Schedule your first meeting to get started</p>
          <button onClick={() => setShowCreate(true)} className="px-6 py-3 rounded-xl text-white text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
            Schedule Meeting
          </button>
        </div>
      )}

      {/* Grouped meetings */}
      {Object.entries(grouped).map(([dateLabel, dayMeetings]) => (
        <div key={dateLabel} className="mb-8">
          <h3 className="text-xs font-bold text-surface-400 uppercase tracking-wider mb-3">{dateLabel}</h3>
          <div className="space-y-3 stagger-children">
            {dayMeetings.map((meeting) => {
              const myRsvp = getMyRSVP(meeting);
              const isOrganizer = meeting.organizer._id === user?.id;
              const accepted = meeting.attendees.filter((a) => a.status === 'accepted').length;
              const total = meeting.attendees.length;

              return (
                <Link
                  key={meeting._id}
                  href={`/meetings/${meeting._id}`}
                  className={`group flex items-stretch bg-white rounded-2xl border border-surface-200 overflow-hidden hover:shadow-lg hover:border-surface-300 transition-all duration-300 ${
                    meeting.status === 'cancelled' ? 'opacity-50' : ''
                  }`}
                >
                  {/* Color stripe */}
                  <div className="w-1.5 flex-shrink-0" style={{ background: meeting.color }} />

                  <div className="flex-1 p-5 flex items-center gap-5">
                    {/* Time block */}
                    <div className="text-center flex-shrink-0 w-20">
                      <div className="text-lg font-bold text-surface-800">{meeting.startTime}</div>
                      <div className="text-[11px] text-surface-400">{meeting.endTime}</div>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-bold text-surface-800 group-hover:text-brand-700 transition-colors truncate">
                          {meeting.title}
                        </h4>
                        {meeting.status === 'cancelled' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-600">CANCELLED</span>
                        )}
                        {recurrenceLabel(meeting.recurrence) && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-violet-100 text-violet-700 flex items-center gap-1">
                            🔁 {recurrenceLabel(meeting.recurrence)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-surface-400">
                        {meeting.location && (
                          <span className="flex items-center gap-1">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                            {meeting.location}
                          </span>
                        )}
                        {meeting.meetingLink && (
                          <span className="flex items-center gap-1 text-brand-600">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>
                            Virtual
                          </span>
                        )}
                        <span>by {isOrganizer ? 'You' : meeting.organizer.name}</span>
                      </div>
                    </div>

                    {/* Attendees + RSVP */}
                    <div className="flex items-center gap-4 flex-shrink-0">
                      <div className="text-right">
                        <div className="flex -space-x-2 justify-end mb-1">
                          {meeting.attendees.slice(0, 5).map((a) => (
                            <div
                              key={a._id}
                              className={`w-7 h-7 rounded-full border-2 border-white flex items-center justify-center text-[10px] font-bold ${
                                a.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' :
                                a.status === 'declined' ? 'bg-red-100 text-red-600' :
                                'bg-surface-100 text-surface-500'
                              }`}
                              title={`${a.user.name} — ${a.status}`}
                            >
                              {a.user.name.charAt(0)}
                            </div>
                          ))}
                        </div>
                        <span className="text-[10px] text-surface-400">{accepted}/{total} accepted</span>
                      </div>

                      {/* Quick RSVP buttons */}
                      {!isOrganizer && myRsvp === 'pending' && meeting.status !== 'cancelled' && (
                        <div className="flex gap-1" onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}>
                          <button onClick={() => handleRSVP(meeting._id, 'accepted')} className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors">
                            Accept
                          </button>
                          <button onClick={() => handleRSVP(meeting._id, 'declined')} className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                            Decline
                          </button>
                        </div>
                      )}
                      {myRsvp && myRsvp !== 'pending' && (
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize ${rsvpBadge(myRsvp)}`}>
                          {myRsvp}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ))}

      {/* Create Meeting Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Schedule Meeting" size="lg">
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-surface-600 mb-1.5">Meeting Title</label>
              <input
                type="text" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Weekly Standup, Menu Review, Budget Meeting..."
                className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-600 mb-1.5">Date</label>
              <input
                type="date" value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-surface-600 mb-1.5">Start</label>
                <input
                  type="time" value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-surface-600 mb-1.5">End</label>
                <input
                  type="time" value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-600 mb-1.5">Location</label>
              <input
                type="text" value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="Office, Conference Room A..."
                className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-surface-600 mb-1.5">Meeting Link</label>
              <input
                type="url" value={form.meetingLink}
                onChange={(e) => setForm({ ...form, meetingLink: e.target.value })}
                placeholder="https://zoom.us/j/..."
                className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Description / Agenda</label>
            <textarea
              value={form.agenda}
              onChange={(e) => setForm({ ...form, agenda: e.target.value })}
              placeholder="Topics to discuss, goals for this meeting..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none"
            />
          </div>

          {/* Recurrence */}
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Repeat</label>
            <div className="flex gap-2 flex-wrap">
              {recurrenceOptions.map((r) => (
                <button
                  key={r.value} type="button"
                  onClick={() => setForm({ ...form, recurrence: { ...form.recurrence, type: r.value } })}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    form.recurrence.type === r.value ? 'bg-brand-500 text-white' : 'bg-surface-50 text-surface-600 hover:bg-surface-100'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
            {form.recurrence.type !== 'none' && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-sm text-surface-500">Repeat for</span>
                <input
                  type="number" min="2" max="52"
                  value={form.recurrence.endAfter || 12}
                  onChange={(e) => setForm({ ...form, recurrence: { ...form.recurrence, endAfter: parseInt(e.target.value) || 12 } })}
                  className="w-16 px-3 py-1.5 rounded-lg border border-surface-200 text-sm text-center outline-none"
                />
                <span className="text-sm text-surface-500">occurrences</span>
              </div>
            )}
          </div>

          {/* Color */}
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Color</label>
            <div className="flex gap-2">
              {meetingColors.map((c) => (
                <button
                  key={c} type="button"
                  onClick={() => setForm({ ...form, color: c })}
                  className={`w-8 h-8 rounded-lg transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-brand-500 scale-110' : 'hover:scale-105'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          {/* Attendees */}
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">
              Invite Attendees
              <span className="text-xs text-surface-400 font-normal ml-1">(they&apos;ll receive a notification to RSVP)</span>
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {allUsers?.filter((u) => u._id !== user?.id).map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    form.attendees.includes(u._id) ? 'border-brand-300 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <input type="checkbox" checked={form.attendees.includes(u._id)} onChange={() => toggleAttendee(u._id)} className="sr-only" />
                  <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">
                    {u.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-surface-800">{u.name}</div>
                    <div className="text-xs text-surface-400">{u.email}</div>
                  </div>
                  {form.attendees.includes(u._id) && (
                    <svg className="text-brand-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600">Cancel</button>
            <button type="submit" disabled={creating || !form.title || !form.date} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
              {creating ? 'Scheduling...' : 'Schedule Meeting'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
