export type SourceType = "text" | "url";
export type ItemStatus = "draft" | "processed" | "archived";

export interface Session {
  userId: string;
  email: string;
}

export interface User {
  id: string;
  email: string;
  password: string;
  createdAt: string;
}

export interface KnowledgeItem {
  id: string;
  userId: string;
  title: string;
  sourceType: SourceType;
  sourceUrl?: string;
  rawContent: string;
  images?: string[];
  status: ItemStatus;
  isStarred: boolean;
  tags: string[];
  embedding?: number[];
  summaryShort: string;
  summaryBullets: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Citation {
  id: string;
  title: string;
  snippet: string;
  sourceUrl?: string;
}

export interface QAResult {
  id: string;
  userId: string;
  question: string;
  answer: string;
  citations: Citation[];
  createdAt: string;
}

export interface UserSettings {
  userId: string;
  openAIApiKey?: string;
  preferredModel?: string;
  embeddingModel?: string;
  openAIBaseUrl?: string;
}
