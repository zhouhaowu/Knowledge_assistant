"use client";

import AppShell from "@/components/app-shell";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { getKnowledgeItems } from "@/lib/storage";
import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

export default function KnowledgeListPage() {
  const { session, loading } = useRequireAuth();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<string>("all");

  const items = useMemo(() => {
    if (!session) return [];
    return getKnowledgeItems(session.userId);
  }, [session]);

  const filtered = items.filter((item) => {
    const matchQ = `${item.title} ${item.rawContent} ${item.tags.join(" ")}`.toLowerCase().includes(q.toLowerCase());
    const matchStatus = status === "all" ? true : item.status === status;
    return matchQ && matchStatus;
  });

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  return (
    <AppShell email={session.email}>
      <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">知识库</h2>
            <p className="text-xs text-slate-500">共 {filtered.length} 条匹配结果</p>
          </div>
          <Link href="/knowledge/new" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-sm text-white shadow-sm hover:opacity-95">
            <Plus size={14} />
            新建知识
          </Link>
        </div>
        <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-[1fr_160px]">
          <label className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 outline-none ring-blue-100 focus:ring"
              placeholder="搜索标题 / 内容 / 标签"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <select className="rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none ring-blue-100 focus:ring" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="all">全部状态</option>
            <option value="draft">草稿</option>
            <option value="processed">已加工</option>
            <option value="archived">已归档</option>
          </select>
        </div>

        <div className="space-y-3">
          {filtered.map((item) => (
            <Link key={item.id} href={`/knowledge/${item.id}`} className="block rounded-xl border border-slate-200/80 bg-white/80 p-3 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">{item.title}</p>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{item.status}</span>
              </div>
              <p className="mt-1 text-sm text-slate-600">{item.summaryShort || item.rawContent.slice(0, 80)}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {item.tags.map((tag) => (
                  <span key={tag} className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700">#{tag}</span>
                ))}
                {item.sourceUrl ? <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">链接来源</span> : null}
                {item.images && item.images.length > 0 ? <span className="rounded bg-violet-50 px-2 py-0.5 text-xs text-violet-700">含图片 {item.images.length}</span> : null}
              </div>
            </Link>
          ))}
          {filtered.length === 0 ? <p className="text-sm text-slate-500">没有匹配结果。</p> : null}
        </div>
      </div>
    </AppShell>
  );
}
