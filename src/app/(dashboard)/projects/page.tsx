'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { useApi, apiPost, apiDelete } from '@/hooks/useApi';
import Modal from '@/components/ui/Modal';

interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
}

interface Project {
  _id: string;
  name: string;
  description?: string;
  color: string;
  status: string;
  owner: User;
  members: User[];
  createdAt: string;
  updatedAt: string;
}

const projectColors = ['#4c6ef5', '#10b981', '#f59e0b', '#f43f5e', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'];

export default function ProjectsPage() {
  const { user } = useAuth();
  const { data: projects, loading, refetch } = useApi<Project[]>('/api/projects');
  const { data: allUsers } = useApi<User[]>('/api/users');
  const [showCreate, setShowCreate] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', color: '#4c6ef5', members: [] as string[] });
  const [creating, setCreating] = useState(false);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const result = await apiPost('/api/projects', formData);
    if (result.success) {
      setShowCreate(false);
      setFormData({ name: '', description: '', color: '#4c6ef5', members: [] });
      refetch();
    }
    setCreating(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this project and all its data?')) return;
    await apiDelete(`/api/projects/${id}`);
    refetch();
  };

  const toggleMember = (id: string) => {
    setFormData((prev) => ({
      ...prev,
      members: prev.members.includes(id) ? prev.members.filter((m) => m !== id) : [...prev.members, id],
    }));
  };

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-surface-900" style={{ fontFamily: 'var(--font-display)' }}>
            Projects
          </h1>
          <p className="text-surface-400 mt-1">
            {projects?.length || 0} active project{(projects?.length || 0) !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-white text-sm font-semibold hover:shadow-lg hover:shadow-brand-500/25 transition-all active:scale-[0.97]"
          style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19"/>
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Project
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-48 rounded-2xl bg-white border border-surface-200 animate-pulse" />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && (!projects || projects.length === 0) && (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto mb-6 rounded-3xl bg-brand-50 flex items-center justify-center">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#4c6ef5" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h3 className="text-xl font-bold text-surface-800 mb-2">No projects yet</h3>
          <p className="text-surface-400 mb-6">Create your first project to get started</p>
          <button
            onClick={() => setShowCreate(true)}
            className="px-6 py-3 rounded-xl text-white text-sm font-semibold"
            style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
          >
            Create Project
          </button>
        </div>
      )}

      {/* Project cards */}
      {projects && projects.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 stagger-children">
          {projects.map((project) => (
            <Link
              key={project._id}
              href={`/projects/${project._id}`}
              className="group relative bg-white rounded-2xl border border-surface-200 p-6 hover:shadow-xl hover:shadow-surface-200/50 hover:border-surface-300 transition-all duration-300 hover:-translate-y-0.5"
            >
              {/* Color bar */}
              <div
                className="absolute top-0 left-6 right-6 h-1 rounded-b-full opacity-60 group-hover:opacity-100 transition-opacity"
                style={{ background: project.color }}
              />

              <div className="flex items-start justify-between mb-4 mt-2">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-lg font-bold"
                  style={{ background: project.color }}
                >
                  {project.name.charAt(0)}
                </div>
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(project._id); }}
                  className="p-2 rounded-lg text-surface-300 hover:bg-red-50 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"/>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                  </svg>
                </button>
              </div>

              <h3 className="text-lg font-bold text-surface-800 mb-1 group-hover:text-brand-700 transition-colors">
                {project.name}
              </h3>
              {project.description && (
                <p className="text-sm text-surface-400 line-clamp-2 mb-4">{project.description}</p>
              )}

              <div className="flex items-center justify-between mt-auto pt-4 border-t border-surface-100">
                <div className="flex -space-x-2">
                  {project.members.slice(0, 4).map((member) => (
                    <div
                      key={member._id}
                      className="w-7 h-7 rounded-full bg-brand-100 border-2 border-white flex items-center justify-center text-xs font-bold text-brand-700"
                      title={member.name}
                    >
                      {member.name.charAt(0)}
                    </div>
                  ))}
                  {project.members.length > 4 && (
                    <div className="w-7 h-7 rounded-full bg-surface-100 border-2 border-white flex items-center justify-center text-xs font-medium text-surface-500">
                      +{project.members.length - 4}
                    </div>
                  )}
                </div>
                <span className={`px-2.5 py-1 rounded-full text-xs font-medium status-${project.status}`}>
                  {project.status}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Modal */}
      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="New Project">
        <form onSubmit={handleCreate} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Project Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., SpaceChips Restaurant"
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none transition-colors"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="What's this project about?"
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-surface-200 text-sm focus:border-brand-500 outline-none resize-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Color</label>
            <div className="flex gap-2">
              {projectColors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: c })}
                  className={`w-9 h-9 rounded-xl transition-all ${formData.color === c ? 'ring-2 ring-offset-2 ring-brand-500 scale-110' : 'hover:scale-105'}`}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-surface-600 mb-1.5">Team Members</label>
            <div className="space-y-2">
              {allUsers?.filter((u) => u._id !== user?.id).map((u) => (
                <label
                  key={u._id}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    formData.members.includes(u._id)
                      ? 'border-brand-300 bg-brand-50'
                      : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={formData.members.includes(u._id)}
                    onChange={() => toggleMember(u._id)}
                    className="sr-only"
                  />
                  <div className="w-8 h-8 rounded-lg bg-brand-100 flex items-center justify-center text-xs font-bold text-brand-700">
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-surface-800">{u.name}</div>
                    <div className="text-xs text-surface-400">{u.email}</div>
                  </div>
                  {formData.members.includes(u._id) && (
                    <svg className="ml-auto text-brand-500" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12"/>
                    </svg>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="flex-1 py-2.5 rounded-xl border border-surface-200 text-sm font-medium text-surface-600 hover:bg-surface-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !formData.name}
              className="flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 transition-all"
              style={{ background: 'linear-gradient(135deg, #4c6ef5, #7c3aed)' }}
            >
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
