import { auth } from './firebase';
import type { ScorePart } from './scoring';
import type { Email, Lead, LeadStatus } from '../types';

export const API_BASE: string = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '/api' : 'http://localhost:8000');

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

export type NewLead = Omit<Lead, 'id' | 'createdAt' | 'score' | 'status'> & Partial<Pick<Lead, 'score' | 'status'>>;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await auth?.currentUser?.getIdToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  if (!res.ok) {
    let message = `${res.status} ${res.statusText}`;
    try { const body = await res.json(); if (typeof body.detail === 'string') message = body.detail; } catch { /* keep default */ }
    throw new ApiError(message, res.status);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: body === undefined ? undefined : JSON.stringify(body) });

export const getLeads = () => request<Lead[]>('/leads?limit=500');
export const getLead = (id: string) => request<Lead>(`/leads/${id}`);
export const createLead = (lead: NewLead) => request<Lead>('/leads', json('POST', lead));
export const updateLeadStatus = (id: string, status: LeadStatus) => request<Lead>(`/leads/${id}/status`, json('PATCH', { status }));
export const deleteLeads = (leadIds: string[]) => request<{ deleted: number }>('/leads/bulk-delete', json('POST', { leadIds }));

export interface ResearchResult {
  companyName: string; website: string; industry: string; location: string; summary: string;
  founderName: string; founderRole: string; contactEmail: string; opportunities: string[];
  source: 'ai' | 'heuristic';
}
export const researchWebsite = (website: string) => request<ResearchResult>('/ai/research', json('POST', { website }));
export const enrichLead = (id: string) => request<Lead>(`/ai/enrich/${id}`, json('POST'));
export const discoverLeads = (industry: string, location: string, limit: number) =>
  request<Lead[]>('/discover', json('POST', { industry, location, limit }));

export const getEmails = () => request<Email[]>('/emails');
export const generateEmailFor = (id: string) => request<Email>(`/ai/email/${id}`, json('POST'));
export const sendEmail = (id: string) => request<Email>(`/emails/${id}/send`, json('POST'));
export const updateEmail = (id: string, patch: Partial<Pick<Email, 'subject' | 'body'>>) => request<Email>(`/emails/${id}`, json('PATCH', patch));
export const deleteEmail = (id: string) => request<void>(`/emails/${id}`, json('DELETE'));

export const getLeadScore = (id: string) => request<{ score: number; parts: ScorePart[] }>(`/leads/${id}/score`).then((r) => r.parts);
export const getScoring = () => request<Record<string, number>>('/settings/scoring');
export const saveScoring = (weights: Record<string, number>) => request<Record<string, number>>('/settings/scoring', json('PUT', weights));
export const rescoreAll = () => request<{ updated: number }>('/settings/scoring/rescore', json('POST'));
