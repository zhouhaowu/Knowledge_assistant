"use client";

import AppShell from "@/components/app-shell";
import BackButton from "@/components/back-button";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { answerQuestion } from "@/lib/ai";
import { getQaLogs } from "@/lib/storage";
import { Send, Sparkles } from "lucide-react";
import { FormEvent, useState } from "react";

export default function QAPage() {
  const { session, loading } = useRequireAuth();
  const [question, setQuestion] = useState("");
  const [, setRefresh] = useState(0);
  const [asking, setAsking] = useState(false);

  const logs = session ? getQaLogs(session.userId) : [];

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      await answerQuestion(session.userId, question.trim());
      setQuestion("");
      setRefresh((v) => v + 1);
    } finally {
      setAsking(false);
    }
  };

  return (
    <AppShell email={session.email}>
      <div className="space-y-5">
        <form className="rounded-2xl border border-white/70 bg-white/85 p-6 shadow-sm backdrop-blur" onSubmit={submit}>
          <BackButton fallbackHref="/dashboard" />
          <h2 className="mb-1 inline-flex items-center gap-2 text-xl font-semibold">
            <Sparkles size={18} className="text-indigo-500" />
            语义问答（RAG）
          </h2>
          <p className="mb-3 text-sm text-slate-500">支持同义词与语义近似检索，输出带引用证据与来源链接。</p>
          <textarea
            className="min-h-[110px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 transition focus:ring"
            placeholder="例如：我过去关于‘学习效率’都记录了什么？请给出结论和来源。"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
            type="submit"
            disabled={asking}
          >
            <Send size={14} />
            {asking ? "生成中..." : "提问"}
          </button>
        </form>

        <div className="space-y-3">
          {logs.map((log) => (
            <div key={log.id} className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
              <p className="mb-2 text-sm text-slate-500">Q：{log.question}</p>
              <p className="whitespace-pre-wrap text-sm text-slate-800">{log.answer}</p>
              <div className="mt-3 space-y-1">
                {log.citations.map((c) => (
                  <div key={c.id} className="rounded-lg bg-slate-100/80 px-2.5 py-1.5 text-xs text-slate-700">
                    <p>来源：{c.title}</p>
                    <p>证据：{c.snippet}</p>
                    {c.sourceUrl ? (
                      <a
                        className="mt-0.5 inline-block text-blue-600 underline underline-offset-2"
                        href={c.sourceUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        打开原始链接
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {logs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-8 text-center text-sm text-slate-500">
              还没有问答记录，试试提一个问题开始检索。
            </div>
          ) : null}
        </div>
      </div>
    </AppShell>
  );
}
