export type NavSection =
  | 'overview'
  | 'campaigns'
  | 'geo'
  | 'audit'
  | 'integrations'
  | 'settings'
  | 'admin';

export type AIModelKey = 'ChatGPT' | 'Gemini' | 'Claude' | 'Perplexity' | 'Grok';

export type CampaignStatus = 'Ativa' | 'Pausada';

export interface Campaign {
  id: string;
  name: string;
  targetUrl: string;
  targetAudience: string;
  purchaseIntents: string[];
  contextHints: string[];
  guardrail: string;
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

export interface CrossScreenContext {
  source: NavSection;
  note: string;
  campaignDraft?: {
    name?: string;
    targetAudience?: string;
    purchaseIntents?: string;
    contextHints?: string;
    guardrail?: string;
    keyDifferentials?: string;
    channels?: AIModelKey[];
    coupon?: string;
  };
  geoDraft?: {
    domain?: string;
    companyName?: string;
    primaryOffer?: string;
  };
  auditDraft?: {
    prompt?: string;
    brandName?: string;
    brandDomain?: string;
  };
}

export interface AnalystAction {
  label: string;
  targetNav: NavSection;
  contextNote?: string;
  suggestedIntent?: string;
  suggestedChannel?: AIModelKey;
}

export interface StructuredAnalystReply {
  directSummary: string;
  analyzedBasis: string[];
  recommendedAction: AnalystAction | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured?: StructuredAnalystReply;
  timestamp: string;
}

export interface GeoRecommendationReasoning {
  whyCited: string;
  suggestedOfferOrCoupon: string;
  generatedUtmPreview: string;
}

export interface GeoGeneratorResult {
  llmsTxt: string;
  webMcpSnippet: string;
  webMcpManifestJson: string;
  agentToolName?: string;
  readinessTips: string[];
  recommendationReasoning?: GeoRecommendationReasoning;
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
  usedOfferOrCoupon: string;
  generatedUtmLink: string;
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

export type ClientPlan = 'Starter' | 'Growth' | 'Enterprise';
export type ClientAccountStatus = 'Ativa' | 'Onboarding' | 'Pausada';

export interface WorkspaceProfile {
  id: string;
  ownerUid?: string;
  brandName: string;
  brandDomain: string;
  sector: string;
  competitors: string[];
  plan: ClientPlan;
  accountStatus: ClientAccountStatus;
  mcpApiKey: string;
  monthlyAuditLimit: number;
  auditsUsed: number;
}

export interface ClientTenant {
  profile: WorkspaceProfile;
  campaigns: Campaign[];
  geoResult: GeoGeneratorResult | null;
  auditHistory: AuditRunResult[];
}

export interface SkillDefinition {
  slug: string;
  name: string;
  title: string;
  audience: string;
  summary: string;
  triggers: string[];
  mcpTools: string[];
  markdown: string;
}

export interface DomainVerifyResult {
  domain: string;
  checkedAt: string;
  llmsTxt: {
    ok: boolean;
    status: number | null;
    preview: string;
    error?: string;
  };
  webMcpManifest: {
    ok: boolean;
    status: number | null;
    validJson: boolean;
    toolsCount: number;
    error?: string;
  };
}

export interface TrackingEvent {
  id: string;
  tenantId: string;
  campaignId: string;
  campaignName: string;
  type: 'click' | 'conversion';
  channel: AIModelKey;
  coupon?: string;
  revenue: number;
  orderId?: string;
  createdAt: string;
}
