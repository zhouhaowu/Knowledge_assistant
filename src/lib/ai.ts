import { Citation, KnowledgeItem, QAResult } from "@/lib/types";
import { getKnowledgeItems, getSettings, saveQaLog, updateKnowledgeItem } from "@/lib/storage";

const EMBED_COOLDOWN_MS = 10 * 60 * 1000;
const EMBED_FAIL_UNTIL_KEY = "pkb_embed_fail_until";

const now = () => Date.now();

const getEmbedFailUntil = (userId: string) => {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(`${EMBED_FAIL_UNTIL_KEY}_${userId}`);
  if (!raw) return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
};

const inEmbedCooldown = (userId: string) => now() < getEmbedFailUntil(userId);

const setEmbedCooldown = (userId: string, ms = EMBED_COOLDOWN_MS) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`${EMBED_FAIL_UNTIL_KEY}_${userId}`, String(now() + ms));
};

const clearEmbedCooldown = (userId: string) => {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(`${EMBED_FAIL_UNTIL_KEY}_${userId}`);
};

const stopWords = new Set([
  "的",
  "了",
  "和",
  "是",
  "在",
  "我",
  "你",
  "他",
  "她",
  "它",
  "我们",
  "他们",
  "a",
  "an",
  "the",
  "to",
  "of",
  "for",
  "is",
  "are",
  "都",
  "把",
  "与",
  "及",
  "并",
  "中",
  "里",
  "上",
  "下",
  "于",
  "个",
  "这",
  "那",
  "一个",
]);

const synonymGroups: string[][] = [
  ["学习", "复习", "记忆", "背诵"],
  ["效率", "效能", "产出", "生产力"],
  ["计划", "规划", "排期", "roadmap"],
  ["总结", "复盘", "回顾", "反思"],
  ["知识库", "笔记", "知识管理", "secondbrain"],
  ["专注", "注意力", "心流", "focus"],
  ["时间管理", "番茄钟", "pomodoro", "时间分配"],
  ["ai", "llm", "模型", "大模型", "gpt"],
  ["检索", "搜索", "召回", "query"],
  ["链接", "url", "网页", "网站", "文章"],
];

const synonymMap = (() => {
  const map = new Map<string, Set<string>>();
  for (const group of synonymGroups) {
    for (const word of group) {
      map.set(word, new Set(group));
    }
  }
  return map;
})();

const splitTerms = (text: string) =>
  text
    .toLowerCase()
    .split(/[^\p{L}\p{N}:/._-]+/u)
    .map((w) => w.trim())
    .filter((w) => w.length > 1 && !stopWords.has(w));

const cjkNgrams = (text: string) => {
  const grams: string[] = [];
  const chunks = text.toLowerCase().match(/[\u4e00-\u9fff]{2,}/g) ?? [];
  for (const chunk of chunks) {
    grams.push(chunk);
    for (let i = 0; i < chunk.length - 1; i += 1) grams.push(chunk.slice(i, i + 2));
    for (let i = 0; i < chunk.length - 2; i += 1) grams.push(chunk.slice(i, i + 3));
  }
  return grams;
};

const expandBySynonym = (tokens: string[]) => {
  const expanded = new Set<string>();
  for (const token of tokens) {
    expanded.add(token);
    const syns = synonymMap.get(token);
    if (syns) syns.forEach((s) => expanded.add(s));
  }
  return [...expanded];
};

const tokenize = (text: string) => expandBySynonym([...splitTerms(text), ...cjkNgrams(text)]);

const toTf = (tokens: string[]) => {
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  return tf;
};

const cosineSimilarity = (a: Map<string, number>, b: Map<string, number>) => {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (const [, value] of a) normA += value * value;
  for (const [, value] of b) normB += value * value;
  for (const [k, av] of a) {
    const bv = b.get(k) ?? 0;
    dot += av * bv;
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

const overlapScore = (aTokens: string[], bTokens: string[]) => {
  const a = new Set(aTokens);
  const b = new Set(bTokens);
  let inter = 0;
  for (const t of a) if (b.has(t)) inter += 1;
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : inter / union;
};

const cosineArray = (a: number[], b: number[]) => {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};

export const generateSummaryAndTags = (content: string) => {
  const clean = content.replace(/\s+/g, " ").trim();
  const summaryShort = clean.slice(0, 140) + (clean.length > 140 ? "..." : "");

  const sentences = clean
    .split(/[。！？.!?]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const bullets = sentences.length > 0 ? sentences : ["建议补充更完整内容，便于生成结构化要点。"];

  const tokens = tokenize(clean);
  const freq = new Map<string, number>();
  tokens.forEach((t) => freq.set(t, (freq.get(t) ?? 0) + 1));
  const tags = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => k);

  return {
    summaryShort: summaryShort || "暂无摘要",
    summaryBullets: bullets,
    autoTags: tags.length > 0 ? tags : ["待整理"],
  };
};

const callProcessModel = async (
  apiKey: string,
  model: string,
  content: string,
  baseUrl?: string,
) => {
  const res = await fetch("/api/ai/process", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey, model, baseUrl, content }),
  });
  if (!res.ok) throw new Error("调用外部模型失败");
  return (await res.json()) as {
    summaryShort: string;
    summaryBullets: string[];
    autoTags: string[];
  };
};

export const generateSummaryAndTagsWithModel = async (content: string, userId: string) => {
  const fallback = generateSummaryAndTags(content);
  const settings = getSettings(userId);
  if (!settings.openAIApiKey) return fallback;

  try {
    const model = settings.preferredModel || "gpt-4.1-mini";
    return await callProcessModel(settings.openAIApiKey, model, content, settings.openAIBaseUrl);
  } catch {
    return fallback;
  }
};

const callEmbeddingModel = async (
  apiKey: string,
  model: string,
  input: string,
  baseUrl?: string,
) => {
  const res = await fetch("/api/ai/embed", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey, model, baseUrl, input }),
  });
  if (!res.ok) throw new Error("调用向量模型失败");
  const data = (await res.json()) as { embedding: number[] };
  return data.embedding;
};

export const generateEmbeddingWithModel = async (text: string, userId: string): Promise<number[] | null> => {
  const settings = getSettings(userId);
  if (!settings.openAIApiKey) return null;
  if (inEmbedCooldown(userId)) return null;

  try {
    const model = settings.embeddingModel || "text-embedding-3-small";
    const embedding = await callEmbeddingModel(settings.openAIApiKey, model, text, settings.openAIBaseUrl);
    clearEmbedCooldown(userId);
    return embedding;
  } catch {
    setEmbedCooldown(userId);
    return null;
  }
};

const retrieveCitationsByLexical = (items: KnowledgeItem[], question: string): Citation[] => {
  const qTokens = tokenize(question);
  const qTf = toTf(qTokens);

  return items
    .map((item) => {
      const docText = `${item.title} ${item.rawContent} ${item.summaryShort} ${item.tags.join(" ")} ${item.sourceUrl ?? ""}`;
      const docTokens = tokenize(docText);
      const docTf = toTf(docTokens);

      const semantic = cosineSimilarity(qTf, docTf);
      const overlap = overlapScore(qTokens, docTokens);
      const titleBoost = overlapScore(tokenize(item.title), qTokens) * 0.3;
      const urlBoost = item.sourceUrl && question.includes("链接") ? 0.08 : 0;
      const score = semantic * 0.62 + overlap * 0.28 + titleBoost + urlBoost;

      return { item, score };
    })
    .filter((x) => x.score > 0.06)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ item }) => ({
      id: item.id,
      title: item.title,
      snippet: item.summaryShort || item.rawContent.slice(0, 100),
      sourceUrl: item.sourceUrl,
    }));
};

export const retrieveCitations = async (items: KnowledgeItem[], question: string, userId: string): Promise<Citation[]> => {
  const settings = getSettings(userId);
  if (!settings.openAIApiKey) return retrieveCitationsByLexical(items, question);
  if (inEmbedCooldown(userId)) return retrieveCitationsByLexical(items, question);

  let queryEmbedding: number[] | null = null;
  try {
    const model = settings.embeddingModel || "text-embedding-3-small";
    queryEmbedding = await callEmbeddingModel(settings.openAIApiKey, model, question, settings.openAIBaseUrl);
    clearEmbedCooldown(userId);
  } catch {
    setEmbedCooldown(userId);
    return retrieveCitationsByLexical(items, question);
  }

  if (!queryEmbedding) return retrieveCitationsByLexical(items, question);

  const qTokens = tokenize(question);
  const qTf = toTf(qTokens);

  return items
    .map((item) => {
      const docText = `${item.title} ${item.rawContent} ${item.summaryShort} ${item.tags.join(" ")} ${item.sourceUrl ?? ""}`;
      const docTokens = tokenize(docText);
      const docTf = toTf(docTokens);

      const lexicalSemantic = cosineSimilarity(qTf, docTf);
      const lexicalOverlap = overlapScore(qTokens, docTokens);
      const lexicalTitle = overlapScore(tokenize(item.title), qTokens) * 0.3;
      const lexicalScore = lexicalSemantic * 0.62 + lexicalOverlap * 0.28 + lexicalTitle;

      const vectorScore = item.embedding ? cosineArray(queryEmbedding, item.embedding) : 0;
      const score = item.embedding ? vectorScore * 0.75 + lexicalScore * 0.25 : lexicalScore;

      return { item, score };
    })
    .filter((x) => x.score > 0.06)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ item }) => ({
      id: item.id,
      title: item.title,
      snippet: item.summaryShort || item.rawContent.slice(0, 100),
      sourceUrl: item.sourceUrl,
    }));
};

const callQaModel = async (
  apiKey: string,
  model: string,
  question: string,
  citations: Citation[],
  baseUrl?: string,
) => {
  const res = await fetch("/api/ai/qa", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ apiKey, model, baseUrl, question, citations }),
  });
  if (!res.ok) throw new Error("调用外部模型失败");
  return (await res.json()) as { answer: string };
};

const localAnswer = (citations: Citation[]) =>
  citations.length === 0
    ? "当前知识库中相关证据不足。建议先补充该主题的笔记或链接，再进行提问。"
    : `基于你的知识库，我认为核心结论是：\n${citations
        .map((c, idx) => `${idx + 1}. ${c.snippet}${c.sourceUrl ? `（来源链接：${c.sourceUrl}）` : ""}`)
        .join("\n")}\n\n建议：将以上结论合并为可执行清单，并补充时间节点。`;

export const answerQuestion = async (userId: string, question: string): Promise<QAResult> => {
  let items = getKnowledgeItems(userId).filter((i) => i.status !== "archived");

  const settings = getSettings(userId);
  if (settings.openAIApiKey && !inEmbedCooldown(userId)) {
    const lackingEmbedding = items.filter((i) => !i.embedding || i.embedding.length === 0).slice(0, 12);
    if (lackingEmbedding.length > 0) {
      const embModel = settings.embeddingModel || "text-embedding-3-small";
      for (const item of lackingEmbedding) {
        try {
          const embedding = await callEmbeddingModel(
            settings.openAIApiKey as string,
            embModel,
            `${item.title}\n${item.rawContent || item.summaryShort}`,
            settings.openAIBaseUrl,
          );
          updateKnowledgeItem(userId, item.id, (origin) => ({ ...origin, embedding }));
          clearEmbedCooldown(userId);
        } catch {
          setEmbedCooldown(userId);
          break;
        }
      }
      items = getKnowledgeItems(userId).filter((i) => i.status !== "archived");
    }
  }

  const citations = await retrieveCitations(items, question, userId);

  let answer = localAnswer(citations);
  if (settings.openAIApiKey && citations.length > 0) {
    try {
      const model = settings.preferredModel || "gpt-4.1-mini";
      const res = await callQaModel(settings.openAIApiKey, model, question, citations, settings.openAIBaseUrl);
      if (res.answer?.trim()) answer = res.answer.trim();
    } catch {
      // keep local fallback answer
    }
  }

  return saveQaLog({ userId, question, answer, citations });
};
