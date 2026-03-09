'use client';

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPost, apiPut, apiDelete } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';
import TaskBoard from '@/components/tasks/TaskBoard';
import TaskDetail from '@/components/tasks/TaskDetail';

interface User { _id: string; name: string; email: string; avatar?: string; }
interface Column { _id: string; key: string; label: string; color: string; bg: string; order: number; }
interface Department { _id: string; name: string; description?: string; color: string; order: number; lead?: User; members: User[]; columns: Column[]; }
interface ProjectData {
  _id: string; name: string; description?: string; color: string; status: string;
  owner: User; members: User[]; departments: Department[];
  totalDepartments: number; isOwner: boolean;
}

const deptColors = ['#10b981', '#f59e0b', '#4c6ef5', '#f43f5e', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: project, loading, refetch } = useApi<ProjectData>(`/api/projects/${id}`);
  const { data: allUsers } = useApi<User[]>('/api/users');

  const [activeDept, setActiveDept] = useState<string | null>(null);
  const [showCreateDept, setShowCreateDept] = useState(false);
  const [deptForm, setDeptForm] = useState({ name: '', description: '', color: '#10b981', members: [] as string[] });
  const [creating, setCreating] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const result = await apiPost('/api/departments', {
      ...deptForm,
      project: id,
    });
    if (result.success) {
      setShowCreateDept(false);
      setDeptForm({ name: '', description: '', color: '#10b981', members: [] });
      refetch();
    }
    setCreating(false);
  };

  const handleDeleteDept = async (deptId: string) => {
    if (!confirm('Delete this department and all its tasks?')) return;
    await apiDelete(`/api/departments/${deptId}`);
    if (activeDept === deptId) setActiveDept(null);
    refetch();
  };

  const toggleDeptMember = (userId: string) => {
    setDeptForm((prev) => ({
      ...prev,
      members: prev.members.includes(userId)
        ? prev.members.filter((m) => m !== userId)
        : [...prev.members, userId],
    }));
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="h-12 w-64 bg-surface-200 rounded-xl animate-pulse mb-6" />
        <div className="h-8 w-96 bg-surface-100 rounded-lg animate-pulse mb-8" />
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-32 bg-white rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 text-center py-20">
        <p className="text-surface-400">Project not found</p>
        <button onClick={() => router.push('/projects')} className="mt-4 text-brand-600 text-sm font-medium">
          Back to Projects
        </button>
      </div>
    );
  }

  const currentDept = activeDept ? project.departments.find((d) => d._id === activeDept) : null;

  return (
    <div className="h-screen flex flex-col">
      {/* Project header */}
      <div className="px-8 pt-6 pb-4 border-b border-surface-200 bg-white">
        <div className="flex items-center gap-3 mb-1">
          <button onClick={() => router.push('/projects')} className="text-surface-400 hover:text-surface-600 transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
          </button>
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: project.color }}>
            {project.name.charAt(0)}
          </div>
          <h1 className="text-2xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
            {project.name}
          </h1>
          <span className={`ml-2 px-2.5 py-0.5 rounded-full text-xs font-medium status-${project.status}`}>
            {project.status}
          </span>
        </div>
        {project.description && (
          <p className="text-sm text-surface-400 ml-12">{project.description}</p>
        )}

        {/* Department tabs */}
        <div className="flex items-center gap-2 mt-5 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveDept(null)}
            className={`px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
              !activeDept ? 'bg-surface-900 text-white' : 'text-surface-500 hover:bg-surface-100'
            }`}
          >
            Overview
          </button>
          {project.departments.map((dept) => (
            <button
              key={dept._id}
              onClick={() => setActiveDept(dept._id)}
              className={`group flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeDept === dept._id ? 'text-white' : 'text-surface-500 hover:bg-surface-100'
              }`}
              style={activeDept === dept._id ? { background: dept.color } : {}}
            >
              <span className="w-2 h-2 rounded-full" style={{ background: dept.color }} />
              {dept.name}
              <span className="text-[10px] opacity-60">({dept.members.length})</span>
              <button
                onClick={(e) => { e.stopPropagation(); handleDeleteDept(dept._id); }}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-white/20 transition-all"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </button>
          ))}
          <button
            onClick={() => setShowCreateDept(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium text-surface-400 hover:bg-surface-100 hover:text-surface-600 transition-all whitespace-nowrap"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Department
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {!activeDept ? (
          /* Overview - show all departments as cards */
          <div className="p-8 overflow-y-auto h-full">
            {project.totalDepartments > project.departments.length && (
              <div className="mb-4 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 text-sm">
                You have access to {project.departments.length} of {project.totalDepartments} departments. Ask the project owner to invite you to others.
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
              {project.departments.map((dept) => (
                <button
                  key={dept._id}
                  onClick={() => setActiveDept(dept._id)}
                  className="group text-left bg-white rounded-2xl border border-surface-200 p-6 hover:shadow-lg hover:border-surface-300 transition-all duration-300 hover:-translate-y-0.5"
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-bold" style={{ background: dept.color }}>
                      {dept.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-surface-800 group-hover:text-brand-700 transition-colors">{dept.name}</h3>
                      {dept.description && <p className="text-xs text-surface-400 truncate">{dept.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    {dept.members.length > 0 && (
                      <div className="flex -space-x-2">
                        {dept.members.slice(0, 5).map((m) => (
                          <div key={m._id} className="w-6 h-6 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-[10px] font-bold text-brand-700">
                            {m.name.charAt(0)}
                          </div>
                        ))}
                        {dept.members.length > 5 && (
                          <div className="w-6 h-6 rounded-full bg-surface-100 border-2 border-white flex items-center justify-center text-[10px] font-medium text-surface-500">
                            +{dept.members.length - 5}
                          </div>
                        )}
                      </div>
                    )}
                    <span className="text-[10px] text-surface-400 bg-surface-50 px-2 py-0.5 rounded-full">
                      {dept.columns?.length || 0} columns
                    </span>
                  </div>
                </button>
              ))}

              {/* Add department card */}
              <button
                onClick={() => setShowCreateDept(true)}
                className="flex flex-col items-center justify-center bg-white/50 rounded-2xl border-2 border-dashed border-surface-200 p-6 hover:border-brand-400 hover:bg-brand-50/30 transition-all text-surface-400 hover:text-brand-600 min-h-[160px]"
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span className="text-sm font-medium mt-2">Add Department</span>
              </button>
            </div>
          </div>
        ) : (
          /* Task Board for selected department */
          <TaskBoard
            departmentId={activeDept}
            projectId={id}
            members={currentDept?.members || project.members}
            allUsers={allUsers || []}
            onTaskClick={setSelectedTaskId}
            onDeptUpdate={refetch}
          />
        )}
      </div>

      {/* Task Detail Slide-over */}
      {selectedTaskId && (
        <TaskDetail
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
          members={currentDept?.members || project.members}
        />
      )}

      {/* Create Department Modal */}
      <Modal isOpen={showCreateDept} onClose={() => setShowCreateDept(false)} title="New Department">
        <form onSubmit={handleCreateDept} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Department Name</label>
            <input
              type="text"
              value={deptForm.name}
              onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
              placeholder="e.g., Menu & Cuisine, Marketing, Procurement..."
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Description</label>
            <textarea
              value={deptForm.description}
              onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
              placeholder="Brief description of this department's responsibilities"
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Color</label>
            <div className="flex gap-2">
              {deptColors.map((c) => (
                <button
                  key={c} type="button"
                  onClick={() => setDeptForm({ ...deptForm, color: c })}
                  className={`w-8 h-8 rounded-lg transition-all ${deptForm.color === c ? 'ring-2 ring-offset-2 ring-brand-500 scale-110' : 'hover:scale-105'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          {/* Invite members to this department */}
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">
              Invite Members
              <span className="text-xs text-surface-400 font-normal ml-1">(only invited users can see this board)</span>
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {allUsers?.filter((u) => u._id !== user?.id).map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    deptForm.members.includes(u._id) ? 'border-brand-300 bg-brand-50' : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <input type="checkbox" checked={deptForm.members.includes(u._id)} onChange={() => toggleDeptMember(u._id)} className="sr-only" />
                  <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">
                    {u.name.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-surface-800">{u.name}</div>
                    <div className="text-xs text-surface-400">{u.email}</div>
                  </div>
                  {deptForm.members.includes(u._id) && (
                    <svg className="text-brand-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </label>
              ))}
            </div>
            <p className="text-[11px] text-surface-400 mt-2">
              You&apos;re automatically added. You can invite more members later from the board.
            </p>
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowCreateDept(false)} className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600 hover:bg-surface-50">
              Cancel
            </button>
            <button type="submit" disabled={creating || !deptForm.name} className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50" style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}>
              {creating ? 'Creating...' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
