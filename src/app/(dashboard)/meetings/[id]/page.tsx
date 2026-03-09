'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPut, apiDelete } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Attendee { _id: string; user: User; status: string; respondedAt?: string; }
interface MeetingData {
  _id: string; title: string; description?: string; date: string; startTime: string; endTime: string;
  timezone: string; location?: string; meetingLink?: string; color: string; status: string;
  organizer: User; attendees: Attendee[];
  recurrence: { type: string; interval?: number; endAfter?: number; };
  recurringParent?: string;
  project?: { _id: string; name: string; color: string; };
  agenda?: string; notes?: string;
  reminderMinutes: number[];
  isOrganizer: boolean;
  upcomingInstances: { _id: string; date: string; startTime: string; }[];
  createdAt: string;
}

const recurrenceLabels: Record<string, string> = {
  none: 'One-time', daily: 'Daily', weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly', custom: 'Custom',
};

const rsvpStyles: Record<string, { bg: string; text: string; label: string; }> = {
  accepted: { bg: 'bg-emerald-100', text: 'text-emerald-700', label: 'Accepted' },
  declined: { bg: 'bg-red-100', text: 'text-red-700', label: 'Declined' },
  tentative: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Tentative' },
  pending: { bg: 'bg-surface-100', text: 'text-surface-500', label: 'Pending' },
};

export default function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: allUsers } = useApi<User[]>('/api/users');
  const [meeting, setMeeting] = useState<MeetingData | null>(null);
  const [loading, setLoading] = useState(true);

  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [showInvite, setShowInvite] = useState(false);
  const [editingNotes, setEditingNotes] = useState(false);
  const [notes, setNotes] = useState('');

  const fetchMeeting = useCallback(async () => {
    try {
      const res = await fetch(`/api/meetings/${id}`);
      const data = await res.json();
      if (data.success) { setMeeting(data.data); setNotes(data.data.notes || ''); }
    } catch { /* */ }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    setMeeting(null);
    setLoading(true);
    fetchMeeting();
  }, [fetchMeeting]);

  const handleRSVP = async (status: string) => {
    await apiPut(`/api/meetings/${id}`, { _action: 'rsvp', status });
    fetchMeeting();
  };

  const handleSendAlert = async () => {
    await apiPut(`/api/meetings/${id}`, {
      _action: 'send_alert',
      customMessage: alertMessage,
    });
    setShowAlert(false);
    setAlertMessage('');
    alert('Alert sent to all attendees!');
  };

  const handleCancel = async () => {
    if (!confirm('Cancel this meeting? All attendees will be notified.')) return;
    await apiPut(`/api/meetings/${id}`, { _action: 'cancel' });
    fetchMeeting();
  };

  const handleDelete = async () => {
    if (!confirm('Delete this meeting permanently? This cannot be undone.')) return;
    await apiDelete(`/api/meetings/${id}`);
    router.push('/meetings');
  };

  const handleInvite = async (userId: string) => {
    await apiPut(`/api/meetings/${id}`, { _action: 'add_attendee', userId });
    fetchMeeting();
  };

  const handleRemoveAttendee = async (userId: string) => {
    if (!confirm('Remove this person? They will be notified.')) return;
    await apiPut(`/api/meetings/${id}`, { _action: 'remove_attendee', userId });
    fetchMeeting();
  };

  const handleSaveNotes = async () => {
    await apiPut(`/api/meetings/${id}`, { notes });
    setEditingNotes(false);
    fetchMeeting();
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="h-12 w-64 bg-surface-200 rounded-xl animate-pulse mb-4" />
        <div className="h-64 bg-white rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="p-8 text-center py-20">
        <p className="text-surface-400">Meeting not found or access denied</p>
        <button onClick={() => router.push('/meetings')} className="mt-4 text-brand-600 text-sm font-medium">Back to Meetings</button>
      </div>
    );
  }

  const myRsvp = meeting.attendees.find((a) => a.user._id === user?.id)?.status;
  const accepted = meeting.attendees.filter((a) => a.status === 'accepted');
  const declined = meeting.attendees.filter((a) => a.status === 'declined');
  const tentative = meeting.attendees.filter((a) => a.status === 'tentative');
  const pending = meeting.attendees.filter((a) => a.status === 'pending');
  const isPast = new Date(meeting.date) < new Date(new Date().toDateString());
  const isCancelled = meeting.status === 'cancelled';
  const dateStr = new Date(meeting.date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="p-8 max-w-4xl">
      {/* Back */}
      <button onClick={() => router.push('/meetings')} className="flex items-center gap-2 text-surface-400 hover:text-surface-600 transition-colors mb-6 text-sm">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        Back to Meetings
      </button>

      {/* Header card */}
      <div className={`bg-white rounded-2xl border border-surface-200 overflow-hidden mb-6 ${isCancelled ? 'opacity-60' : ''}`}>
        <div className="h-2" style={{ background: meeting.color }} />
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
                  {meeting.title}
                </h1>
                {isCancelled && <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-600">CANCELLED</span>}
                {meeting.recurrence.type !== 'none' && (
                  <span className="px-3 py-1 rounded-full text-xs font-medium bg-violet-100 text-violet-700">
                    🔁 {recurrenceLabels[meeting.recurrence.type]}
                  </span>
                )}
              </div>
              {meeting.description && <p className="text-sm text-surface-400">{meeting.description}</p>}
            </div>

            {/* Organizer actions */}
            {meeting.isOrganizer && !isCancelled && (
              <div className="flex gap-2">
                <button onClick={() => setShowAlert(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-amber-50 text-amber-700 hover:bg-amber-100 transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  Send Alert
                </button>
                <button onClick={handleCancel} className="px-3 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                  Cancel Meeting
                </button>
              </div>
            )}
          </div>

          {/* Details grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="p-3 rounded-xl bg-surface-50">
              <div className="text-[10px] font-semibold text-surface-400 uppercase tracking-wider mb-1">Date</div>
              <div className="text-sm font-bold text-surface-800">{dateStr}</div>
            </div>
            <div className="p-3 rounded-xl bg-surface-50">
              <div className="text-[10px] font-semibold text-surface-400 uppercase tracking-wider mb-1">Time</div>
              <div className="text-sm font-bold text-surface-800">{meeting.startTime} – {meeting.endTime}</div>
            </div>
            {meeting.location && (
              <div className="p-3 rounded-xl bg-surface-50">
                <div className="text-[10px] font-semibold text-surface-400 uppercase tracking-wider mb-1">Location</div>
                <div className="text-sm font-bold text-surface-800">{meeting.location}</div>
              </div>
            )}
            {meeting.meetingLink && (
              <div className="p-3 rounded-xl bg-surface-50">
                <div className="text-[10px] font-semibold text-surface-400 uppercase tracking-wider mb-1">Link</div>
                <a href={meeting.meetingLink} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-brand-600 hover:text-brand-700 truncate block">
                  Join Meeting →
                </a>
              </div>
            )}
          </div>

          {/* My RSVP */}
          {!meeting.isOrganizer && !isCancelled && !isPast && (
            <div className="flex items-center gap-3 p-4 rounded-xl bg-brand-50 border border-brand-100 mb-6">
              <span className="text-sm font-medium text-surface-700">Your RSVP:</span>
              {(['accepted', 'tentative', 'declined'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => handleRSVP(s)}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                    myRsvp === s
                      ? `${rsvpStyles[s].bg} ${rsvpStyles[s].text} ring-2 ring-offset-1 ring-current`
                      : 'bg-white text-surface-500 border border-surface-200 hover:border-surface-300'
                  }`}
                >
                  {s === 'accepted' ? '✓ Accept' : s === 'tentative' ? '? Maybe' : '✕ Decline'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Two column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Agenda + Notes */}
        <div className="lg:col-span-2 space-y-6">
          {/* Agenda */}
          {meeting.agenda && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6">
              <h3 className="font-bold text-surface-800 mb-3" style={{ fontFamily: 'var(--font-display)' }}>Agenda</h3>
              <p className="text-sm text-surface-600 whitespace-pre-wrap leading-relaxed">{meeting.agenda}</p>
            </div>
          )}

          {/* Notes */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-surface-800" style={{ fontFamily: 'var(--font-display)' }}>Meeting Notes</h3>
              {!editingNotes && (
                <button onClick={() => setEditingNotes(true)} className="text-xs text-brand-600 font-medium hover:text-brand-700">
                  {notes ? 'Edit' : 'Add Notes'}
                </button>
              )}
            </div>
            {editingNotes ? (
              <div>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={8}
                  placeholder="Write meeting notes, action items, decisions made..."
                  className="w-full px-4 py-3 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none"
                  autoFocus
                />
                <div className="flex gap-2 mt-2">
                  <button onClick={handleSaveNotes} className="px-4 py-2 rounded-lg text-xs font-semibold text-white bg-brand-500 hover:bg-brand-600">Save</button>
                  <button onClick={() => { setEditingNotes(false); setNotes(meeting.notes || ''); }} className="px-4 py-2 rounded-lg text-xs font-medium text-surface-500">Cancel</button>
                </div>
              </div>
            ) : notes ? (
              <p className="text-sm text-surface-600 whitespace-pre-wrap leading-relaxed">{notes}</p>
            ) : (
              <p className="text-sm text-surface-400 italic">No notes yet. Click &quot;Add Notes&quot; to capture key discussions and action items.</p>
            )}
          </div>

          {/* Upcoming recurrences */}
          {meeting.upcomingInstances && meeting.upcomingInstances.length > 0 && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6">
              <h3 className="font-bold text-surface-800 mb-3" style={{ fontFamily: 'var(--font-display)' }}>Upcoming Occurrences</h3>
              <div className="space-y-2">
                {meeting.upcomingInstances.slice(0, 8).map((inst) => (
                  <div key={inst._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-50">
                    <span className="text-sm text-surface-700">
                      {new Date(inst.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}
                    </span>
                    <span className="text-xs text-surface-400">{inst.startTime}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Attendees */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-surface-800" style={{ fontFamily: 'var(--font-display)' }}>
                Attendees ({meeting.attendees.length})
              </h3>
              {meeting.isOrganizer && (
                <button onClick={() => setShowInvite(true)} className="text-xs text-brand-600 font-semibold hover:text-brand-700 flex items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                  Invite
                </button>
              )}
            </div>

            {/* RSVP summary */}
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[
                { count: accepted.length, label: 'Yes', color: 'bg-emerald-100 text-emerald-700' },
                { count: tentative.length, label: 'Maybe', color: 'bg-amber-100 text-amber-700' },
                { count: declined.length, label: 'No', color: 'bg-red-100 text-red-700' },
                { count: pending.length, label: 'Pending', color: 'bg-surface-100 text-surface-500' },
              ].map((s) => (
                <div key={s.label} className={`text-center p-2 rounded-xl ${s.color}`}>
                  <div className="text-lg font-bold">{s.count}</div>
                  <div className="text-[10px] font-semibold">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Attendee list */}
            <div className="space-y-2">
              {/* Organizer */}
              <div className="flex items-center gap-3 p-3 rounded-xl bg-brand-50 border border-brand-100">
                <div className="w-9 h-9 rounded-xl bg-brand-500 flex items-center justify-center text-white text-xs font-bold">
                  {meeting.organizer.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-surface-800">{meeting.organizer.name}</div>
                  <div className="text-[10px] text-brand-600 font-medium">Organizer</div>
                </div>
              </div>

              {meeting.attendees
                .filter((a) => a.user._id !== meeting.organizer._id)
                .map((a) => {
                  const style = rsvpStyles[a.status] || rsvpStyles.pending;
                  return (
                    <div key={a._id} className="group flex items-center gap-3 p-3 rounded-xl hover:bg-surface-50 transition-colors">
                      <div className={`w-9 h-9 rounded-xl ${style.bg} flex items-center justify-center ${style.text} text-xs font-bold`}>
                        {a.user.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-surface-800">{a.user.name}</div>
                        <div className={`text-[10px] font-semibold ${style.text}`}>{style.label}</div>
                      </div>
                      {meeting.isOrganizer && (
                        <button
                          onClick={() => handleRemoveAttendee(a.user._id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-surface-300 hover:bg-red-50 hover:text-red-500 transition-all"
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Danger zone */}
          {meeting.isOrganizer && (
            <div className="bg-white rounded-2xl border border-red-200 p-6">
              <h3 className="text-sm font-bold text-red-600 mb-2">Danger Zone</h3>
              <button onClick={handleDelete} className="w-full py-2.5 rounded-xl border-2 border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors">
                Delete Meeting
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Send Alert Modal */}
      <Modal isOpen={showAlert} onClose={() => setShowAlert(false)} title="Send Alert to Attendees" size="sm">
        <div className="space-y-4">
          <p className="text-sm text-surface-500">
            This will send a notification to all {meeting.attendees.length - 1} attendee(s) reminding them about this meeting.
          </p>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Custom Message (optional)</label>
            <textarea
              value={alertMessage}
              onChange={(e) => setAlertMessage(e.target.value)}
              placeholder="e.g., Please prepare your updates for tomorrow's meeting..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowAlert(false)} className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600">Cancel</button>
            <button onClick={handleSendAlert} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold bg-amber-500 hover:bg-amber-600">
              Send Alert
            </button>
          </div>
        </div>
      </Modal>

      {/* Invite Modal */}
      <Modal isOpen={showInvite} onClose={() => setShowInvite(false)} title="Invite to Meeting" size="sm">
        <div className="space-y-2">
          {allUsers?.filter((u) => !meeting.attendees.some((a) => a.user._id === u._id)).map((u) => (
            <div key={u._id} className="flex items-center justify-between p-3 rounded-xl border border-surface-200 hover:border-brand-300 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-surface-200 flex items-center justify-center text-xs font-bold text-surface-600">
                  {u.name.charAt(0)}
                </div>
                <div>
                  <div className="text-sm font-medium text-surface-800">{u.name}</div>
                  <div className="text-xs text-surface-400">{u.email}</div>
                </div>
              </div>
              <button onClick={() => handleInvite(u._id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 transition-colors">
                Invite
              </button>
            </div>
          ))}
          {allUsers?.filter((u) => !meeting.attendees.some((a) => a.user._id === u._id)).length === 0 && (
            <p className="text-sm text-surface-400 text-center py-6">Everyone is already invited</p>
          )}
        </div>
      </Modal>
    </div>
  );
}
