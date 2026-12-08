export type NavSection = 'overview' | 'campaigns' | 'geo' | 'audit';

export type AIModelKey = 'ChatGPT' | 'Gemini' | 'Claude' | 'Perplexity' | 'Grok';

export type CampaignStatus = 'Ativa' | 'Pausada';

export interface Campaign {
  id: string;
  name: string;
  targetUrl: string;
  targetAudience: string;
  purchaseIntents: string[];
  keyDifferentials: string;
  maxCpc: number;
  dailyBudget: number;
  status: CampaignStatus;
  utmLink: string;
  aiCoupon: string;
  llmImpressions: number;
  mcpClicks: number;
  conversionRate: number;
  attributedRevenue: number;
  spend: number;
  roas: number;
  channels: AIModelKey[];
  createdAt: string;
}

export interface CitationTrendPoint {
  day: string;
  ChatGPT: number;
  Gemini: number;
  Claude: number;
  Perplexity: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface GeoGeneratorResult {
  llmsTxt: string;
  webMcpSnippet: string;
  readinessTips: string[];
  generatedAt: string;
}

export interface AuditModelResult {
  model: 'ChatGPT' | 'Gemini' | 'Claude';
  simulatedResponse: string;
  brandMentioned: boolean;
  brandPosition: number | null;
  winnerBrand: string;
  sentiment: 'Positivo' | 'Neutro' | 'Ausente';
  citationReason: string;
  actionableTips: string[];
}

export interface AuditRunResult {
  id: string;
  prompt: string;
  brandName: string;
  brandDomain: string;
  competitors: string[];
  overallSummary: string;
  models: AuditModelResult[];
  createdAt: string;
}

export interface WorkspaceProfile {
  brandName: string;
  brandDomain: string;
  sector: string;
  competitors: string[];
}
