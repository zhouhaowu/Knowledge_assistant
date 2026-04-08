"use client";

import AppShell from "@/components/app-shell";
import BackButton from "@/components/back-button";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { getKnowledgeItems } from "@/lib/storage";
import { Check, Copy, Download } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useMemo, useState } from "react";

export default function ReviewPage() {
  const { session, loading } = useRequireAuth();
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => {
    if (!session) return "";
    const items = getKnowledgeItems(session.userId);
    const weekly = items.slice(0, 7);
    const starred = weekly.filter((i) => i.isStarred);

    return `# 每周复盘\n\n## 本周新增（${weekly.length}）\n${weekly
      .map((i) => `- ${i.title}`)
      .join("\n")}\n\n## 高价值知识\n${starred.length > 0 ? starred.map((i) => `- ${i.title}`).join("\n") : "- 暂无收藏条目"}\n\n## 核心洞察\n- 本周高频主题：${weekly
      .flatMap((i) => i.tags)
      .slice(0, 5)
      .join("、") || "待提炼"}\n\n## 待行动项\n- 将高价值条目拆解为 3 个可执行任务\n- 规划下周重点学习主题`; // markdown
  }, [session]);

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  const downloadMarkdown = () => {
    const blob = new Blob([report], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `weekly-review-${date}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <AppShell email={session.email}>
      <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <BackButton fallbackHref="/dashboard" />
            <h2 className="mb-1 text-lg font-semibold">每周复盘生成</h2>
            <p className="text-sm text-slate-600">支持一键复制为 Markdown，用于周报提交或二次编辑。</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
              onClick={downloadMarkdown}
            >
              <Download size={14} />
              导出 .md
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
              onClick={async () => {
                await navigator.clipboard.writeText(report);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              {copied ? "已复制" : "复制 Markdown"}
            </button>
          </div>
        </div>
        <div className="min-h-[360px] rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-700 [&_h1]:mb-6 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:text-indigo-600 [&_h1]:tracking-tight [&_h2]:mt-8 [&_h2]:mb-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-blue-600 [&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:text-xl [&_h3]:font-bold [&_h3]:text-violet-600 [&_p]:my-3 [&_ul]:my-3 [&_li]:my-1">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{report}</ReactMarkdown>
        </div>
        <details className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-sm font-medium text-slate-700">查看原始 Markdown 代码</summary>
          <textarea className="mt-3 min-h-[180px] w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm" value={report} readOnly />
        </details>
      </div>
    </AppShell>
  );
}
