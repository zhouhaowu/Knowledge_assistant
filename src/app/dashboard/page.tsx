"use client";

import AppShell from "@/components/app-shell";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { getKnowledgeItems } from "@/lib/storage";
import { BookOpenCheck, Plus, Sparkles, Star } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";

export default function DashboardPage() {
  const { session, loading } = useRequireAuth();

  const items = useMemo(() => {
    if (!session) return [];
    return getKnowledgeItems(session.userId);
  }, [session]);

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  const processed = items.filter((i) => i.status === "processed").length;
  const starred = items.filter((i) => i.isStarred).length;

  return (
    <AppShell email={session.email}>
      <div className="space-y-6">
        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
            <div className="mb-2 inline-flex rounded-lg bg-blue-50 p-2 text-blue-600">
              <BookOpenCheck size={16} />
            </div>
            <p className="text-sm text-slate-500">知识总数</p>
            <p className="mt-1 text-3xl font-bold">{items.length}</p>
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
            <div className="mb-2 inline-flex rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <Sparkles size={16} />
            </div>
            <p className="text-sm text-slate-500">已 AI 加工</p>
            <p className="mt-1 text-3xl font-bold">{processed}</p>
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
            <div className="mb-2 inline-flex rounded-lg bg-amber-50 p-2 text-amber-600">
              <Star size={16} />
            </div>
            <p className="text-sm text-slate-500">收藏条目</p>
            <p className="mt-1 text-3xl font-bold">{starred}</p>
          </div>
        </section>

        <section className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">最近更新</h2>
            <Link href="/knowledge/new" className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-sm text-white shadow-sm hover:opacity-95">
              <Plus size={14} />
              新建知识
            </Link>
          </div>
          <div className="space-y-3">
            {items.slice(0, 6).map((item) => (
              <Link key={item.id} href={`/knowledge/${item.id}`} className="block rounded-xl border border-slate-200/80 p-3 transition hover:-translate-y-0.5 hover:bg-slate-50">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{item.title}</p>
                  <span className="text-xs text-slate-500">{new Date(item.updatedAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">{item.summaryShort || "尚未生成摘要"}</p>
              </Link>
            ))}
            {items.length === 0 ? <p className="text-sm text-slate-500">还没有知识条目，先创建一条吧。</p> : null}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
