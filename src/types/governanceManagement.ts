export interface AiUsageEvent {
  id: string;
  occurredAt: string;
  actorUserId: string;
  context: string;
  provider: 'mistral' | 'gemini' | 'ollama';
  model: string;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
  estimatedCostUsd: number;
}

export interface SafeguardingAuditEvent {
  id: string;
  occurredAt: string;
  actorUserId: string;
  learnerProfileId?: string;
  route: string;
  category: 'self_harm' | 'abuse' | 'sexual_content' | 'violence' | 'personal_data';
  severity: 'review' | 'urgent';
  contentHash: string;
  status: 'open' | 'reviewed';
}

export interface AiBudgetConfig {
  dailyBudgetUsd: number;
  maxRequestUsd: number;
  enabled: boolean;
}

