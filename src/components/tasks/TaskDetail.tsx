'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { apiPost, apiPut, apiDelete } from '@/hooks/useApi';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface ChecklistItem { _id: string; text: string; completed: boolean; }
interface Comment { _id: string; content: string; author: User; createdAt: string; }
interface SubTask { _id: string; title: string; status: string; assignees: User[]; }
interface Column { _id: string; key: string; label: string; color: string; bg: string; order: number; }
interface TaskData {
  _id: string; title: string; description?: string; status: string; priority: string;
  department: { _id: string; name: string; color: string; };
  project: { _id: string; name: string; };
  assignees: User[]; createdBy: User;
  dueDate?: string; startDate?: string;
  labels: string[]; checklist: ChecklistItem[];
  attachments: { _id: string; originalName: string; size: number; }[];
  subtasks: SubTask[]; comments: Comment[];
  createdAt: string; updatedAt: string;
}

interface TaskDetailProps { taskId: string; onClose: () => void; members: User[]; }

const priorities = [
  { key: 'low', label: 'Low', icon: '⚪' },
  { key: 'medium', label: 'Medium', icon: '🟡' },
  { key: 'high', label: 'High', icon: '🟠' },
  { key: 'urgent', label: 'Urgent', icon: '🔴' },
];

export default function TaskDetail({ taskId, onClose, members }: TaskDetailProps) {
  const { user } = useAuth();
  const [task, setTask] = useState<TaskData | null>(null);
  const [loading, setLoading] = useState(true);
  const [columns, setColumns] = useState<Column[]>([]);
  const [comment, setComment] = useState('');
  const [newCheckItem, setNewCheckItem] = useState('');
  const [newSubtask, setNewSubtask] = useState('');
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');

  const fetchTask = useCallback(async () => {
    try {
      const res = await fetch(`/api/tasks/${taskId}`);
      const data = await res.json();
      if (data.success) {
        setTask(data.data);
        // Fetch department columns for status dropdown
        try {
          const deptRes = await fetch(`/api/departments/${data.data.department._id}`);
          const deptData = await deptRes.json();
          if (deptData.success && deptData.data.columns) {
            setColumns(deptData.data.columns.sort((a: Column, b: Column) => a.order - b.order));
          }
        } catch { /* columns fallback handled below */ }
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [taskId]);

  useEffect(() => {
    setTask(null);
    setLoading(true);
    setColumns([]);
    fetchTask();
  }, [fetchTask]);

  const updateTask = async (updates: Record<string, unknown>) => {
    const result = await apiPut(`/api/tasks/${taskId}`, updates);
    if (result.success) fetchTask();
  };

  const addComment = async () => {
    if (!comment.trim()) return;
    await apiPost(`/api/tasks/${taskId}/comments`, { content: comment });
    setComment('');
    fetchTask();
  };

  const addChecklistItem = async () => {
    if (!newCheckItem.trim()) return;
    await apiPost(`/api/tasks/${taskId}/checklist`, { text: newCheckItem });
    setNewCheckItem('');
    fetchTask();
  };

  const toggleChecklist = async (itemId: string, completed: boolean) => {
    await apiPut(`/api/tasks/${taskId}/checklist`, { itemId, completed: !completed });
    fetchTask();
  };

  const deleteChecklistItem = async (itemId: string) => {
    await apiDelete(`/api/tasks/${taskId}/checklist`, { itemId });
    fetchTask();
  };

  const addSubtask = async () => {
    if (!newSubtask.trim() || !task) return;
    const defaultStatus = columns.length > 1 ? columns[1].key : columns[0]?.key || 'todo';
    await apiPost('/api/tasks', {
      title: newSubtask,
      department: task.department._id,
      project: task.project._id,
      parentTask: taskId,
      status: defaultStatus,
    });
    setNewSubtask('');
    fetchTask();
  };

  const saveEdit = async () => {
    await updateTask({ title: editTitle, description: editDesc });
    setEditing(false);
  };

  const toggleAssignee = async (userId: string) => {
    if (!task) return;
    const current = task.assignees.map((a) => a._id);
    const updated = current.includes(userId) ? current.filter((id) => id !== userId) : [...current, userId];
    await updateTask({ assignees: updated });
  };

  // Derive status display from columns, with fallback
  const getStatusDisplay = (statusKey: string) => {
    const col = columns.find((c) => c.key === statusKey);
    return {
      label: col?.label || statusKey.replace(/_/g, ' '),
      color: col?.color || '#6b7394',
      bg: col?.bg || '#f1f3f9',
    };
  };

  if (loading) {
    return (
      <>
        <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
        <div className="fixed inset-y-0 right-0 w-[560px] bg-white shadow-2xl z-50 flex items-center justify-center">
          <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
        </div>
      </>
    );
  }

  if (!task) return null;

  const checkDone = task.checklist.filter((c) => c.completed).length;
  const checkTotal = task.checklist.length;
  const checkPercent = checkTotal > 0 ? Math.round((checkDone / checkTotal) * 100) : 0;
  const statusDisplay = getStatusDisplay(task.status);

  return (
    <>
      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed inset-y-0 right-0 w-[560px] bg-white shadow-2xl z-50 flex flex-col animate-slide-in-right overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-surface-100">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg text-xs font-medium" style={{ background: statusDisplay.bg, color: statusDisplay.color }}>
              {statusDisplay.label}
            </span>
            <span className="text-xs text-surface-400">in {task.department.name}</span>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-surface-400 hover:bg-surface-100 transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Title & Description */}
          {editing ? (
            <div className="space-y-3">
              <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="w-full text-xl font-bold outline-none border-b-2 border-brand-300 pb-1" />
              <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} placeholder="Add a description..." className="w-full text-sm text-surface-600 outline-none border border-surface-200 rounded-xl p-3 resize-none" />
              <div className="flex gap-2">
                <button onClick={saveEdit} className="px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-brand-500">Save</button>
                <button onClick={() => setEditing(false)} className="px-4 py-1.5 rounded-lg text-xs font-medium text-surface-500">Cancel</button>
              </div>
            </div>
          ) : (
            <div onClick={() => { setEditing(true); setEditTitle(task.title); setEditDesc(task.description || ''); }} className="cursor-pointer group">
              <h2 className="text-xl font-bold text-surface-900 group-hover:text-brand-700 transition-colors">{task.title}</h2>
              <p className="text-sm text-surface-400 mt-1">{task.description || 'Click to add a description...'}</p>
            </div>
          )}

          {/* Quick Actions Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-surface-400 mb-1 block">Status</label>
              <select
                value={task.status}
                onChange={(e) => updateTask({ status: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500"
              >
                {columns.length > 0
                  ? columns.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)
                  : <option value={task.status}>{task.status.replace(/_/g, ' ')}</option>
                }
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-surface-400 mb-1 block">Priority</label>
              <select
                value={task.priority}
                onChange={(e) => updateTask({ priority: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500"
              >
                {priorities.map((p) => <option key={p.key} value={p.key}>{p.icon} {p.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-surface-400 mb-1 block">Due Date</label>
              <input type="date" value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''} onChange={(e) => updateTask({ dueDate: e.target.value || null })} className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500" />
            </div>
            <div>
              <label className="text-xs font-medium text-surface-400 mb-1 block">Start Date</label>
              <input type="date" value={task.startDate ? new Date(task.startDate).toISOString().split('T')[0] : ''} onChange={(e) => updateTask({ startDate: e.target.value || null })} className="w-full px-3 py-2 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500" />
            </div>
          </div>

          {/* Assignees */}
          <div>
            <label className="text-xs font-medium text-surface-400 mb-2 block">Assignees</label>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const isAssigned = task.assignees.some((a) => a._id === m._id);
                return (
                  <button key={m._id} onClick={() => toggleAssignee(m._id)} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${isAssigned ? 'bg-brand-100 text-brand-700 border border-brand-200' : 'bg-surface-50 text-surface-500 border border-surface-200 hover:border-surface-300'}`}>
                    <div className="w-5 h-5 rounded-full bg-brand-200 flex items-center justify-center text-[9px] font-bold text-brand-800">{m.name.charAt(0)}</div>
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Checklist */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-surface-400">Checklist</label>
              {checkTotal > 0 && <span className="text-xs text-surface-400">{checkPercent}%</span>}
            </div>
            {checkTotal > 0 && (
              <div className="w-full h-1.5 bg-surface-100 rounded-full mb-3">
                <div className="h-full bg-brand-500 rounded-full transition-all" style={{ width: `${checkPercent}%` }} />
              </div>
            )}
            <div className="space-y-1.5">
              {task.checklist.map((item) => (
                <div key={item._id} className="flex items-center gap-2 group">
                  <button onClick={() => toggleChecklist(item._id, item.completed)} className={`w-4 h-4 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${item.completed ? 'bg-brand-500 border-brand-500' : 'border-surface-300 hover:border-brand-400'}`}>
                    {item.completed && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  </button>
                  <span className={`text-sm flex-1 ${item.completed ? 'line-through text-surface-400' : 'text-surface-700'}`}>{item.text}</span>
                  <button onClick={() => deleteChecklistItem(item._id)} className="opacity-0 group-hover:opacity-100 p-1 text-surface-300 hover:text-red-500 transition-all">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 mt-2">
              <input type="text" value={newCheckItem} onChange={(e) => setNewCheckItem(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addChecklistItem()} placeholder="Add checklist item..." className="flex-1 px-3 py-1.5 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500" />
              <button onClick={addChecklistItem} className="px-3 py-1.5 rounded-lg bg-surface-100 text-surface-600 text-sm font-medium hover:bg-surface-200">Add</button>
            </div>
          </div>

          {/* Subtasks */}
          <div>
            <label className="text-xs font-medium text-surface-400 mb-2 block">Subtasks</label>
            <div className="space-y-2">
              {task.subtasks.map((sub) => {
                const subStatus = getStatusDisplay(sub.status);
                return (
                  <div key={sub._id} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-50 border border-surface-100">
                    <span className="w-2 h-2 rounded-full" style={{ background: subStatus.color }} />
                    <span className="text-sm text-surface-700 flex-1">{sub.title}</span>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ background: subStatus.bg, color: subStatus.color }}>
                      {subStatus.label}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2 mt-2">
              <input type="text" value={newSubtask} onChange={(e) => setNewSubtask(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addSubtask()} placeholder="Add subtask..." className="flex-1 px-3 py-1.5 rounded-lg border border-surface-200 text-sm outline-none focus:border-brand-500" />
              <button onClick={addSubtask} className="px-3 py-1.5 rounded-lg bg-surface-100 text-surface-600 text-sm font-medium hover:bg-surface-200">Add</button>
            </div>
          </div>

          {/* Comments */}
          <div>
            <label className="text-xs font-medium text-surface-400 mb-3 block">Comments ({task.comments.length})</label>
            <div className="flex gap-2 mb-4">
              <div className="w-8 h-8 rounded-full bg-brand-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">{user?.name.charAt(0)}</div>
              <div className="flex-1">
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment..." rows={2} className="w-full px-3 py-2 rounded-xl border border-surface-200 text-sm outline-none focus:border-brand-500 resize-none" />
                <button onClick={addComment} disabled={!comment.trim()} className="mt-1 px-4 py-1.5 rounded-lg text-xs font-medium text-white bg-brand-500 disabled:opacity-40 hover:bg-brand-600 transition-colors">Comment</button>
              </div>
            </div>
            <div className="space-y-3">
              {task.comments.map((c) => (
                <div key={c._id} className="flex gap-2">
                  <div className="w-7 h-7 rounded-full bg-surface-200 flex items-center justify-center text-[10px] font-bold text-surface-600 flex-shrink-0">{c.author.name.charAt(0)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-surface-700">{c.author.name}</span>
                      <span className="text-[10px] text-surface-400">{new Date(c.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="text-sm text-surface-600 mt-0.5">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-surface-100 flex items-center justify-between text-[11px] text-surface-400">
          <span>Created {new Date(task.createdAt).toLocaleDateString('en-GB')} by {task.createdBy?.name || 'Unknown'}</span>
          <button onClick={async () => { if (confirm('Delete this task?')) { await apiDelete(`/api/tasks/${taskId}`); onClose(); } }} className="text-red-400 hover:text-red-600 font-medium transition-colors">Delete Task</button>
        </div>
      </div>
    </>
  );
}
