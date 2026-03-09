'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';

export default function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="p-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-surface-900 mb-2" style={{ fontFamily: 'var(--font-display)' }}>
        Settings
      </h1>
      <p className="text-surface-400 mb-8">Manage your account and preferences</p>

      {/* Profile */}
      <div className="bg-white rounded-2xl border border-surface-200 p-6 mb-6">
        <h2 className="font-bold text-surface-800 mb-4">Profile</h2>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-brand-500 flex items-center justify-center text-white text-2xl font-bold">
            {user?.name.charAt(0)}
          </div>
          <div>
            <div className="text-lg font-bold text-surface-800">{user?.name}</div>
            <div className="text-sm text-surface-400">{user?.email}</div>
            <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-700 capitalize">
              {user?.role}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Info */}
      <div className="bg-white rounded-2xl border border-surface-200 p-6 mb-6">
        <h2 className="font-bold text-surface-800 mb-4">About Spacechips</h2>
        <div className="space-y-3 text-sm text-surface-600">
          <p>Spacechips is your team&apos;s project management and communication hub. Features include:</p>
          <div className="grid grid-cols-2 gap-3 mt-3">
            {[
              { label: 'Projects & Departments', desc: 'Hierarchical project organization' },
              { label: 'Kanban Board', desc: 'Visual task management with drag flow' },
              { label: 'Subtasks & Checklists', desc: 'Break work into granular items' },
              { label: 'Chat Rooms', desc: 'Real-time team communication' },
            ].map((f) => (
              <div key={f.label} className="p-3 rounded-xl bg-surface-50">
                <div className="font-semibold text-surface-700 text-xs">{f.label}</div>
                <div className="text-xs text-surface-400 mt-0.5">{f.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Danger zone */}
      <div className="bg-white rounded-2xl border border-red-200 p-6">
        <h2 className="font-bold text-red-600 mb-2">Danger Zone</h2>
        <p className="text-sm text-surface-400 mb-4">Sign out of your account</p>
        <button
          onClick={logout}
          className="px-5 py-2.5 rounded-xl border-2 border-red-200 text-red-600 text-sm font-semibold hover:bg-red-50 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}
