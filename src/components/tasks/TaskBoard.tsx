'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useApi, apiPost, apiPut } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Column { _id: string; key: string; label: string; color: string; bg: string; order: number; }
interface Task {
  _id: string; title: string; description?: string; status: string; priority: string;
  assignees: User[]; dueDate?: string; labels: string[];
  checklist: { _id: string; text: string; completed: boolean; }[];
}
interface DepartmentData {
  _id: string; name: string; color: string; columns: Column[]; members: User[];
}

interface TaskBoardProps {
  departmentId: string;
  projectId: string;
  members: User[];
  allUsers?: User[];
  onTaskClick: (taskId: string) => void;
  onDeptUpdate?: () => void;
}

const COLUMN_PRESETS = [
  { color: '#9ba3be', bg: '#f1f3f9' },
  { color: '#4263eb', bg: '#edf2ff' },
  { color: '#087f5b', bg: '#e6fcf5' },
  { color: '#e67700', bg: '#fff9db' },
  { color: '#c92a2a', bg: '#ffe0e0' },
  { color: '#862e9c', bg: '#f3d9fa' },
  { color: '#0b7285', bg: '#c5f6fa' },
  { color: '#5c940d', bg: '#d8f5a2' },
];

const priorityIcons: Record<string, string> = {
  urgent: '🔴', high: '🟠', medium: '🟡', low: '⚪',
};

export default function TaskBoard({ departmentId, projectId, members, allUsers, onTaskClick, onDeptUpdate }: TaskBoardProps) {
  const { data: tasks, setData: setTasks, loading: tasksLoading, refetch: refetchTasks } = useApi<Task[]>(`/api/tasks?departmentId=${departmentId}`);
  const [dept, setDept] = useState<DepartmentData | null>(null);
  const [deptLoading, setDeptLoading] = useState(true);

  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState('');
  const [showAddColumn, setShowAddColumn] = useState(false);
  const [newColLabel, setNewColLabel] = useState('');
  const [newColPreset, setNewColPreset] = useState(0);
  const [editingCol, setEditingCol] = useState<string | null>(null);
  const [editColLabel, setEditColLabel] = useState('');
  const [showMembers, setShowMembers] = useState(false);

  const fetchDept = useCallback(async () => {
    setDeptLoading(true);
    try {
      const res = await fetch(`/api/departments/${departmentId}`);
      const data = await res.json();
      if (data.success) setDept(data.data);
    } catch { /* ignore */ }
    setDeptLoading(false);
  }, [departmentId]);

  // Reset and refetch when department changes
  useEffect(() => {
    setDept(null);
    setAddingTo(null);
    setEditingCol(null);
    fetchDept();
  }, [fetchDept]);

  const columns = (dept?.columns || []).sort((a, b) => a.order - b.order);

  const handleAddTask = async (status: string) => {
    if (!newTitle.trim()) return;
    const title = newTitle.trim();
    // Optimistic update — show card instantly
    const tempId = `temp-${Date.now()}`;
    setTasks((prev) => [...(prev || []), { _id: tempId, title, status, priority: 'medium', assignees: [], labels: [], checklist: [] } as Task]);
    setNewTitle('');
    setAddingTo(null);
    await apiPost('/api/tasks', { title, department: departmentId, project: projectId, status });
    refetchTasks(); // sync with server to get real ID
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    // Optimistic update — move card instantly
    setTasks((prev) => prev?.map((t) => t._id === taskId ? { ...t, status: newStatus } : t) || null);
    const res = await apiPut(`/api/tasks/${taskId}`, { status: newStatus });
    if (!res.success) refetchTasks(); // revert on failure
  };

  const handleAddColumn = async () => {
    if (!newColLabel.trim()) return;
    const preset = COLUMN_PRESETS[newColPreset];
    await apiPut(`/api/departments/${departmentId}`, {
      _action: 'add_column',
      label: newColLabel.trim(),
      color: preset.color,
      bg: preset.bg,
    });
    setNewColLabel('');
    setShowAddColumn(false);
    fetchDept();
    onDeptUpdate?.();
  };

  const handleRenameColumn = async (colId: string) => {
    if (!editColLabel.trim()) return;
    await apiPut(`/api/departments/${departmentId}`, {
      _action: 'update_column',
      columnId: colId,
      label: editColLabel.trim(),
    });
    setEditingCol(null);
    setEditColLabel('');
    fetchDept();
    onDeptUpdate?.();
  };

  const handleDeleteColumn = async (colId: string, label: string) => {
    if (!confirm(`Delete column "${label}"? Tasks will move to the first remaining column.`)) return;
    await apiPut(`/api/departments/${departmentId}`, {
      _action: 'delete_column',
      columnId: colId,
    });
    fetchDept();
    refetchTasks();
    onDeptUpdate?.();
  };

  const handleInvite = async (userId: string) => {
    await apiPut(`/api/departments/${departmentId}`, { _action: 'invite_member', userId });
    fetchDept();
    onDeptUpdate?.();
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Remove this member from the board?')) return;
    await apiPut(`/api/departments/${departmentId}`, { _action: 'remove_member', userId });
    fetchDept();
    onDeptUpdate?.();
  };

  const getColumnTasks = (key: string) => tasks?.filter((t) => t.status === key) || [];

  if (deptLoading && !dept) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="w-8 h-8 border-3 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Board toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white/50 border-b border-surface-100">
        <span className="text-xs font-medium text-surface-400">
          {columns.length} column{columns.length !== 1 ? 's' : ''} · {tasks?.length || 0} task{(tasks?.length || 0) !== 1 ? 's' : ''}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMembers(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-surface-500 hover:bg-surface-100 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/>
              <line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>
            </svg>
            Members ({dept?.members.length || 0})
          </button>
          <button
            onClick={() => setShowAddColumn(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-brand-600 bg-brand-50 hover:bg-brand-100 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            Add Column
          </button>
        </div>
      </div>

      {/* Kanban columns */}
      <div className="flex-1 overflow-x-auto">
        <div className="flex gap-4 p-6 h-full min-w-max">
          {columns.map((col) => {
            const colTasks = getColumnTasks(col.key);
            return (
              <div key={col._id} className="w-[300px] flex flex-col rounded-2xl" style={{ background: col.bg }}>
                {/* Column header */}
                <div className="flex items-center justify-between px-4 py-3 group">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: col.color }} />
                    {editingCol === col._id ? (
                      <input
                        value={editColLabel}
                        onChange={(e) => setEditColLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRenameColumn(col._id);
                          if (e.key === 'Escape') { setEditingCol(null); setEditColLabel(''); }
                        }}
                        onBlur={() => handleRenameColumn(col._id)}
                        className="text-sm font-bold text-surface-700 bg-transparent outline-none border-b-2 border-brand-400 w-full"
                        autoFocus
                      />
                    ) : (
                      <span
                        className="text-sm font-bold text-surface-700 truncate cursor-pointer hover:text-brand-700 transition-colors"
                        onDoubleClick={() => { setEditingCol(col._id); setEditColLabel(col.label); }}
                        title="Double-click to rename"
                      >
                        {col.label}
                      </span>
                    )}
                    <span className="text-xs text-surface-400 bg-white/60 px-2 py-0.5 rounded-full flex-shrink-0">
                      {colTasks.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      onClick={() => setAddingTo(col.key)}
                      className="p-1 rounded-lg text-surface-400 hover:bg-white/60 hover:text-surface-600 transition-colors"
                      title="Add task"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                      </svg>
                    </button>
                    {columns.length > 1 && (
                      <button
                        onClick={() => handleDeleteColumn(col._id, col.label)}
                        className="p-1 rounded-lg text-surface-300 opacity-0 group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 transition-all"
                        title="Delete column"
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                        </svg>
                      </button>
                    )}
                  </div>
                </div>

                {/* Tasks */}
                <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2.5">
                  {addingTo === col.key && (
                    <div className="bg-white rounded-xl border-2 border-brand-300 p-3 animate-scale-in">
                      <input
                        type="text" value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAddTask(col.key);
                          if (e.key === 'Escape') { setAddingTo(null); setNewTitle(''); }
                        }}
                        placeholder="Task title..."
                        className="w-full text-sm outline-none placeholder-surface-400"
                        autoFocus
                      />
                      <div className="flex gap-2 mt-2">
                        <button onClick={() => handleAddTask(col.key)} className="px-3 py-1 rounded-lg text-xs font-medium text-white bg-brand-500 hover:bg-brand-600">Add</button>
                        <button onClick={() => { setAddingTo(null); setNewTitle(''); }} className="px-3 py-1 rounded-lg text-xs font-medium text-surface-500 hover:bg-surface-100">Cancel</button>
                      </div>
                    </div>
                  )}

                  {tasksLoading ? (
                    <div className="space-y-2">
                      {[1, 2].map((i) => <div key={i} className="h-24 bg-white/50 rounded-xl animate-pulse" />)}
                    </div>
                  ) : (
                    colTasks.map((task) => (
                      <TaskCard
                        key={task._id}
                        task={task}
                        onClick={() => onTaskClick(task._id)}
                        onStatusChange={handleStatusChange}
                        columns={columns}
                      />
                    ))
                  )}
                </div>
              </div>
            );
          })}

          {/* Add column placeholder */}
          <button
            onClick={() => setShowAddColumn(true)}
            className="w-[260px] flex-shrink-0 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-surface-200 hover:border-brand-300 hover:bg-brand-50/20 transition-all text-surface-400 hover:text-brand-600 min-h-[200px]"
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span className="text-sm font-medium mt-2">Add Column</span>
          </button>
        </div>
      </div>

      {/* Add Column Modal */}
      <Modal isOpen={showAddColumn} onClose={() => setShowAddColumn(false)} title="Add Column" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Column Name</label>
            <input
              type="text" value={newColLabel}
              onChange={(e) => setNewColLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddColumn()}
              placeholder="e.g., QA Testing, Blocked, Ready to Ship..."
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
              autoFocus
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLUMN_PRESETS.map((p, i) => (
                <button
                  key={i} type="button"
                  onClick={() => setNewColPreset(i)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${newColPreset === i ? 'ring-2 ring-offset-2 ring-brand-500 scale-110' : 'hover:scale-105'}`}
                  style={{ background: p.bg, border: `2px solid ${p.color}` }}
                >
                  <div className="w-3 h-3 rounded-full" style={{ background: p.color }} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={() => setShowAddColumn(false)} className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600">Cancel</button>
            <button onClick={handleAddColumn} disabled={!newColLabel.trim()} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
              Add Column
            </button>
          </div>
        </div>
      </Modal>

      {/* Members Modal */}
      <Modal isOpen={showMembers} onClose={() => setShowMembers(false)} title="Board Members" size="sm">
        <div className="space-y-4">
          <div>
            <label className="text-xs font-medium text-surface-400 mb-2 block uppercase tracking-wider">Current Members ({dept?.members.length || 0})</label>
            <div className="space-y-2">
              {dept?.members.map((m) => (
                <div key={m._id} className="flex items-center justify-between p-3 rounded-xl bg-surface-50 border border-surface-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">{m.name.charAt(0)}</div>
                    <div>
                      <div className="text-sm font-medium text-surface-800">{m.name}</div>
                      <div className="text-xs text-surface-400">{m.email}</div>
                    </div>
                  </div>
                  <button onClick={() => handleRemoveMember(m._id)} className="p-1.5 rounded-lg text-surface-300 hover:bg-red-50 hover:text-red-500 transition-colors" title="Remove">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
          {allUsers && (
            <div>
              <label className="text-xs font-medium text-surface-400 mb-2 block uppercase tracking-wider">Invite to Board</label>
              <div className="space-y-2">
                {allUsers.filter((u) => !dept?.members.some((m) => m._id === u._id)).map((u) => (
                  <div key={u._id} className="flex items-center justify-between p-3 rounded-xl border border-surface-200 hover:border-brand-300 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-surface-200 flex items-center justify-center text-xs font-bold text-surface-600">{u.name.charAt(0)}</div>
                      <div>
                        <div className="text-sm font-medium text-surface-800">{u.name}</div>
                        <div className="text-xs text-surface-400">{u.email}</div>
                      </div>
                    </div>
                    <button onClick={() => handleInvite(u._id)} className="px-3 py-1.5 rounded-lg text-xs font-semibold text-brand-600 bg-brand-50 hover:bg-brand-100 transition-colors">Invite</button>
                  </div>
                ))}
                {allUsers.filter((u) => !dept?.members.some((m) => m._id === u._id)).length === 0 && (
                  <p className="text-sm text-surface-400 text-center py-4">All team members are already on this board</p>
                )}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

function TaskCard({
  task, onClick, onStatusChange, columns,
}: {
  task: Task;
  onClick: () => void;
  onStatusChange: (id: string, status: string) => void;
  columns: Column[];
}) {
  const checklistDone = task.checklist.filter((c) => c.completed).length;
  const checklistTotal = task.checklist.length;
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();

  return (
    <div
      onClick={onClick}
      className="group bg-white rounded-xl p-3.5 border border-surface-100 hover:border-surface-300 hover:shadow-md cursor-pointer transition-all duration-200"
    >
      {task.labels.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {task.labels.map((l) => (
            <span key={l} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-brand-100 text-brand-700">{l}</span>
          ))}
        </div>
      )}

      <div className="flex items-start gap-2">
        <span className="text-xs mt-0.5">{priorityIcons[task.priority] || '⚪'}</span>
        <h4 className="text-sm font-medium text-surface-800 flex-1 leading-snug">{task.title}</h4>
      </div>

      <div className="flex items-center justify-between mt-3">
        <div className="flex items-center gap-2">
          {task.dueDate && (
            <span className={`flex items-center gap-1 text-[11px] font-medium px-1.5 py-0.5 rounded ${isOverdue ? 'text-red-600 bg-red-50' : 'text-surface-400'}`}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
              {new Date(task.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
            </span>
          )}
          {checklistTotal > 0 && (
            <span className={`flex items-center gap-1 text-[11px] font-medium ${checklistDone === checklistTotal ? 'text-green-600' : 'text-surface-400'}`}>
              ☑ {checklistDone}/{checklistTotal}
            </span>
          )}
        </div>
        <div className="flex -space-x-1.5">
          {task.assignees.slice(0, 3).map((a) => (
            <div key={a._id} className="w-6 h-6 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-brand-700" title={a.name}>
              {a.name.charAt(0)}
            </div>
          ))}
        </div>
      </div>

      <div className="hidden group-hover:flex gap-1 mt-2 pt-2 border-t border-surface-100 flex-wrap">
        {columns.filter((c) => c.key !== task.status).slice(0, 4).map((c) => (
          <button
            key={c.key}
            onClick={(e) => { e.stopPropagation(); onStatusChange(task._id, c.key); }}
            className="flex-1 py-1 rounded-md text-[10px] font-medium transition-colors hover:opacity-80 min-w-0 truncate px-1"
            style={{ background: c.bg, color: c.color }}
          >
            {c.label}
          </button>
        ))}
      </div>
    </div>
  );
}
