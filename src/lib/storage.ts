import { KnowledgeItem, QAResult, Session, User, UserSettings } from "@/lib/types";

const USERS_KEY = "pkb_users";
const SESSION_KEY = "pkb_session";
const ITEMS_KEY = "pkb_items";
const QA_KEY = "pkb_qa_logs";
const SETTINGS_KEY = "pkb_settings";

const isBrowser = () => typeof window !== "undefined";

const read = <T,>(key: string, fallback: T): T => {
  if (!isBrowser()) return fallback;
  const raw = window.localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

const write = <T,>(key: string, value: T) => {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(value));
};

const uid = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

export const registerUser = (email: string, password: string): Session => {
  const users = read<User[]>(USERS_KEY, []);
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error("该邮箱已注册");
  }
  const user: User = { id: uid(), email, password, createdAt: new Date().toISOString() };
  users.push(user);
  write(USERS_KEY, users);

  const session: Session = { userId: user.id, email: user.email };
  write(SESSION_KEY, session);
  return session;
};

export const loginUser = (email: string, password: string): Session => {
  const users = read<User[]>(USERS_KEY, []);
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) throw new Error("邮箱或密码错误");
  const session: Session = { userId: user.id, email: user.email };
  write(SESSION_KEY, session);
  return session;
};

export const getSession = (): Session | null => read<Session | null>(SESSION_KEY, null);

export const logout = () => {
  if (!isBrowser()) return;
  window.localStorage.removeItem(SESSION_KEY);
};

export const getKnowledgeItems = (userId: string): KnowledgeItem[] => {
  const items = read<KnowledgeItem[]>(ITEMS_KEY, []);
  return items
    .filter((i) => i.userId === userId)
    .sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
};

export const saveKnowledgeItem = (item: Omit<KnowledgeItem, "id" | "createdAt" | "updatedAt">): KnowledgeItem => {
  const items = read<KnowledgeItem[]>(ITEMS_KEY, []);
  const created: KnowledgeItem = {
    ...item,
    id: uid(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  items.push(created);
  write(ITEMS_KEY, items);
  return created;
};

export const getKnowledgeById = (userId: string, id: string): KnowledgeItem | null => {
  const items = read<KnowledgeItem[]>(ITEMS_KEY, []);
  return items.find((i) => i.userId === userId && i.id === id) ?? null;
};

export const updateKnowledgeItem = (userId: string, id: string, updater: (item: KnowledgeItem) => KnowledgeItem): KnowledgeItem => {
  const items = read<KnowledgeItem[]>(ITEMS_KEY, []);
  const idx = items.findIndex((i) => i.userId === userId && i.id === id);
  if (idx < 0) throw new Error("知识条目不存在");
  const updated = updater(items[idx]);
  updated.updatedAt = new Date().toISOString();
  items[idx] = updated;
  write(ITEMS_KEY, items);
  return updated;
};

export const deleteKnowledgeItem = (userId: string, id: string) => {
  const items = read<KnowledgeItem[]>(ITEMS_KEY, []);
  const nextItems = items.filter((i) => !(i.userId === userId && i.id === id));
  write(ITEMS_KEY, nextItems);
};

export const getQaLogs = (userId: string): QAResult[] => {
  const logs = read<QAResult[]>(QA_KEY, []);
  return logs
    .filter((i) => i.userId === userId)
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
};

export const saveQaLog = (log: Omit<QAResult, "id" | "createdAt">): QAResult => {
  const logs = read<QAResult[]>(QA_KEY, []);
  const created: QAResult = { ...log, id: uid(), createdAt: new Date().toISOString() };
  logs.push(created);
  write(QA_KEY, logs);
  return created;
};

export const getSettings = (userId: string): UserSettings => {
  const settings = read<UserSettings[]>(SETTINGS_KEY, []);
  return settings.find((s) => s.userId === userId) ?? {
    userId,
    preferredModel: "gpt-4.1-mini",
    embeddingModel: "text-embedding-3-small",
  };
};

export const saveSettings = (newSetting: UserSettings) => {
  const settings = read<UserSettings[]>(SETTINGS_KEY, []);
  const idx = settings.findIndex((s) => s.userId === newSetting.userId);
  if (idx >= 0) settings[idx] = newSetting;
  else settings.push(newSetting);
  write(SETTINGS_KEY, settings);
};
