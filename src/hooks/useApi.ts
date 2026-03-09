'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface ApiState<T> {
  data: T | null;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export function useApi<T>(url: string | null): ApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const urlRef = useRef(url);
  urlRef.current = url;

  const fetchData = useCallback(async () => {
    const currentUrl = urlRef.current;
    if (!currentUrl) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(currentUrl);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || 'Request failed');
      }
    } catch {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, []); // stable reference — url read from ref

  useEffect(() => {
    setData(null);
    setLoading(true);
    fetchData();
  }, [url, fetchData]);

  return { data, setData, loading, error, refetch: fetchData };
}

export async function apiPost<T = unknown>(url: string, body: unknown): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { success: false, error: 'Network error' };
  }
}

export async function apiPut<T = unknown>(url: string, body: unknown): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return await res.json();
  } catch {
    return { success: false, error: 'Network error' };
  }
}

export async function apiDelete(url: string, body?: unknown): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(url, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    return await res.json();
  } catch {
    return { success: false, error: 'Network error' };
  }
}
