// Mirrors backend/app/services/scoring.py so the app still scores leads when the backend is offline.
import type { Lead } from '../types';

export interface ScorePart { key: string; label: string; points: number; max: number }

export const DEFAULT_WEIGHTS: Record<string, number> = { industry: 20, opportunities: 30, size: 15, contact: 20, requirements: 15 };
export const WEIGHT_LABELS: Record<string, string> = {
  industry: 'Industry relevance', opportunities: 'Development opportunities', size: 'Company size',
  contact: 'Contact availability', requirements: 'Business requirements',
};
const TARGET = ['healthcare', 'retail', 'real estate', 'education', 'logistics', 'food & beverage', 'finance', 'hospitality'];
const NEEDS = ['manual', 'spreadsheet', 'phone', 'outdated', 'whatsapp', 'paper', 'legacy', 'google forms'];
const SIZE: Record<string, number> = { '1–10': 0.5, '11–50': 1, '51–200': 1, '201–500': 0.65, '500+': 0.4 };

export function scoreParts(lead: Lead, weights: Record<string, number> = DEFAULT_WEIGHTS): ScorePart[] {
  const summary = lead.summary.toLowerCase();
  const f: Record<string, number> = {
    industry: TARGET.includes(lead.industry.toLowerCase()) ? 1 : 0.4,
    opportunities: Math.min(lead.opportunities.length, 3) / 3,
    size: SIZE[lead.size] ?? 0.5,
    contact: (lead.contactEmail ? 0.6 : 0) + (lead.founderName ? 0.4 : 0),
    requirements: NEEDS.some((w) => summary.includes(w)) ? 1 : summary ? 0.35 : 0,
  };
  return Object.keys(DEFAULT_WEIGHTS).map((key) => ({
    key, label: WEIGHT_LABELS[key], points: Math.floor(f[key] * weights[key] + 0.5), max: weights[key],
  }));
}

export const totalScore = (parts: ScorePart[]): number => Math.min(100, parts.reduce((sum, p) => sum + p.points, 0));
