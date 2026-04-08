"use client";

import AppShell from "@/components/app-shell";
import BackButton from "@/components/back-button";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { getSettings, saveSettings } from "@/lib/storage";
import { Eye, EyeOff, Save } from "lucide-react";
import { FormEvent, useState } from "react";

export default function SettingsPage() {
  const { session, loading } = useRequireAuth();
  const initialSettings = session ? getSettings(session.userId) : null;
  const [openAIApiKey, setOpenAIApiKey] = useState(initialSettings?.openAIApiKey ?? "");
  const [preferredModel, setPreferredModel] = useState(initialSettings?.preferredModel ?? "gpt-4.1-mini");
  const [embeddingModel, setEmbeddingModel] = useState(initialSettings?.embeddingModel ?? "text-embedding-3-small");
  const [openAIBaseUrl, setOpenAIBaseUrl] = useState(initialSettings?.openAIBaseUrl ?? "https://api.openai.com/v1");
  const [saved, setSaved] = useState(false);
  const [showKey, setShowKey] = useState(false);

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    saveSettings({ userId: session.userId, openAIApiKey, preferredModel, embeddingModel, openAIBaseUrl });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };

  return (
    <AppShell email={session.email}>
      <form className="space-y-4 rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur" onSubmit={submit}>
        <BackButton fallbackHref="/dashboard" />
        <h2 className="text-lg font-semibold">设置</h2>
        <div>
          <label className="mb-1 block text-sm text-slate-600">OpenAI API Key（仅本地保存）</label>
          <div className="relative">
            <input
              type={showKey ? "text" : "password"}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 pr-10 outline-none ring-blue-100 focus:ring"
              value={openAIApiKey}
              onChange={(e) => setOpenAIApiKey(e.target.value)}
              placeholder="sk-..."
            />
            <button
              type="button"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-500 hover:bg-slate-100"
              onClick={() => setShowKey((v) => !v)}
            >
              {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-600">默认模型</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            value={preferredModel}
            onChange={(e) => setPreferredModel(e.target.value)}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-600">Embedding 模型（语义检索）</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            value={embeddingModel}
            onChange={(e) => setEmbeddingModel(e.target.value)}
            placeholder="text-embedding-3-small"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-600">模型 Base URL（OpenAI 兼容）</label>
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            value={openAIBaseUrl}
            onChange={(e) => setOpenAIBaseUrl(e.target.value)}
            placeholder="https://api.openai.com/v1"
          />
        </div>
        <button className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-white shadow-sm hover:opacity-95" type="submit">
          <Save size={14} />
          保存设置
        </button>
        {saved ? <p className="text-sm text-green-700">已保存</p> : null}
      </form>
    </AppShell>
  );
}
