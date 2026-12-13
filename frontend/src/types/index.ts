export type LeadStatus = 'New' | 'Contacted' | 'In Talks' | 'Won' | 'Lost';
export const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'In Talks', 'Won', 'Lost'];

export interface Lead {
  id: string;
  companyName: string;
  website: string;
  industry: string;
  location: string;
  size: string;
  summary: string;
  founderName: string;
  founderRole: string;
  contactEmail: string;
  opportunities: string[];
  score: number;
  status: LeadStatus;
  createdAt: string;
}

export interface Email {
  id: string;
  leadId: string;
  companyName: string;
  subject: string;
  body: string;
  sent: boolean;
  createdAt: string;
}
