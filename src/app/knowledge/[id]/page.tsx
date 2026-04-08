"use client";

import AppShell from "@/components/app-shell";
import BackButton from "@/components/back-button";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { generateEmbeddingWithModel, generateSummaryAndTagsWithModel } from "@/lib/ai";
import { deleteKnowledgeItem, getKnowledgeById, updateKnowledgeItem } from "@/lib/storage";
import { Pencil, Save, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { ClipboardEvent, useRef, useState } from "react";

export default function KnowledgeDetailPage() {
  const { session, loading } = useRequireAuth();
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [, setRefresh] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editSourceUrl, setEditSourceUrl] = useState("");
  const [editRawContent, setEditRawContent] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const item = session ? getKnowledgeById(session.userId, params.id) : null;

  const appendImageFiles = (files: File[]) => {
    files.forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        if (typeof dataUrl === "string") {
          setEditImages((prev) => [...prev, dataUrl]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const insertTextAtCursor = (text: string) => {
    const el = contentRef.current;
    if (!el) {
      setEditRawContent((prev) => `${prev}${text}`);
      return;
    }
    const start = el.selectionStart ?? editRawContent.length;
    const end = el.selectionEnd ?? editRawContent.length;
    const next = `${editRawContent.slice(0, start)}${text}${editRawContent.slice(end)}`;
    setEditRawContent(next);
    requestAnimationFrame(() => {
      const pos = start + text.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  const onPasteContent = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData.items || []);
    const imageFiles = items
      .filter((it) => it.type.startsWith("image/"))
      .map((it) => it.getAsFile())
      .filter((f): f is File => Boolean(f));
    if (imageFiles.length === 0) return;
    e.preventDefault();
    insertTextAtCursor(`\n[已粘贴图片 ${editImages.length + 1}]\n`);
    appendImageFiles(imageFiles);
  };

  if (loading) return <LoadingScreen />;
  if (!session) return null;
  if (!item) {
    return (
      <AppShell email={session.email}>
        <div className="rounded-2xl border border-white/70 bg-white/85 p-5 text-sm text-slate-500 shadow-sm backdrop-blur">条目不存在。</div>
      </AppShell>
    );
  }

  return (
    <AppShell email={session.email}>
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
          <div className="mb-3">
            <BackButton fallbackHref="/knowledge" />
          </div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-semibold">{item.title}</h2>
            <div className="flex gap-2">
              <button
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                onClick={() => {
                  updateKnowledgeItem(session.userId, item.id, (i) => ({ ...i, isStarred: !i.isStarred }));
                  setRefresh((v) => v + 1);
                }}
              >
                {item.isStarred ? "取消收藏" : "收藏"}
              </button>
              <button
                className="rounded-xl border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                onClick={() => {
                  updateKnowledgeItem(session.userId, item.id, (i) => ({
                    ...i,
                    status: i.status === "archived" ? "processed" : "archived",
                  }));
                  setRefresh((v) => v + 1);
                }}
              >
                {item.status === "archived" ? "取消归档" : "归档"}
              </button>
              <button
                className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-sm text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={processing}
                onClick={async () => {
                  setProcessing(true);
                  try {
                    const source = item.rawContent || item.title;
                    const [ai, embedding] = await Promise.all([
                      generateSummaryAndTagsWithModel(source, session.userId),
                      generateEmbeddingWithModel(source, session.userId),
                    ]);
                    updateKnowledgeItem(session.userId, item.id, (i) => ({
                      ...i,
                      status: "processed",
                      summaryShort: ai.summaryShort,
                      summaryBullets: ai.summaryBullets,
                      tags: ai.autoTags,
                      embedding: embedding ?? i.embedding,
                    }));
                    setRefresh((v) => v + 1);
                  } finally {
                    setProcessing(false);
                  }
                }}
              >
                {processing ? "处理中..." : "重新 AI 加工"}
              </button>
              <button
                className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={deleting}
                onClick={() => {
                  if (!window.confirm("确定删除这条知识吗？删除后不可恢复。")) return;
                  setDeleting(true);
                  try {
                    deleteKnowledgeItem(session.userId, item.id);
                    router.push("/knowledge");
                  } finally {
                    setDeleting(false);
                  }
                }}
              >
                <Trash2 size={14} />
                {deleting ? "删除中..." : "删除"}
              </button>
              {!editing ? (
                <button
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                  onClick={() => {
                    setEditTitle(item.title);
                    setEditSourceUrl(item.sourceUrl ?? "");
                    setEditRawContent(item.rawContent);
                    setEditImages(item.images ?? []);
                    setEditing(true);
                  }}
                >
                  <Pencil size={14} /> 编辑
                </button>
              ) : (
                <>
                  <button
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100"
                    onClick={() => {
                      setEditing(false);
                      setEditTitle(item.title);
                      setEditSourceUrl(item.sourceUrl ?? "");
                      setEditRawContent(item.rawContent);
                      setEditImages(item.images ?? []);
                    }}
                  >
                    <X size={14} /> 取消
                  </button>
                  <button
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-sm text-white hover:bg-emerald-700"
                    onClick={() => {
                      updateKnowledgeItem(session.userId, item.id, (i) => ({
                        ...i,
                        title: editTitle,
                        sourceUrl: editSourceUrl || undefined,
                        rawContent: editRawContent,
                        images: editImages,
                      }));
                      setEditing(false);
                      setRefresh((v) => v + 1);
                    }}
                  >
                    <Save size={14} /> 保存
                  </button>
                </>
              )}
            </div>
          </div>
          {!editing ? (
            <>
              <p className="mb-2 text-sm text-slate-500">状态：{item.status}</p>
              {item.sourceUrl ? (
                <a
                  className="mb-2 inline-block text-sm text-blue-600 underline underline-offset-2"
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  查看原始链接
                </a>
              ) : null}
            </>
          ) : (
            <div className="mb-3 grid grid-cols-1 gap-2">
              <input
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="标题"
              />
              <input
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                value={editSourceUrl}
                onChange={(e) => setEditSourceUrl(e.target.value)}
                placeholder="来源 URL（可选）"
              />
            </div>
          )}
          <div className="flex flex-wrap gap-1">
            {item.tags.map((tag) => (
              <span key={tag} className="rounded bg-blue-50 px-2 py-0.5 text-xs text-blue-700">#{tag}</span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
          <h3 className="mb-2 font-semibold">AI 摘要</h3>
          <p className="mb-3 text-sm text-slate-700">{item.summaryShort || "暂无摘要"}</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            {item.summaryBullets.map((b, idx) => (
              <li key={`${b}-${idx}`}>{b}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-white/70 bg-white/85 p-5 shadow-sm backdrop-blur">
          <h3 className="mb-2 font-semibold">原文内容</h3>
          {!editing ? (
            <p className="whitespace-pre-wrap text-sm text-slate-700">{item.rawContent}</p>
          ) : (
            <textarea
              ref={contentRef}
              className="min-h-[180px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none ring-blue-100 focus:ring"
              value={editRawContent}
              onChange={(e) => setEditRawContent(e.target.value)}
              onPaste={onPasteContent}
              placeholder="可直接在此输入框粘贴图片"
            />
          )}
          {(editing ? editImages : item.images) && (editing ? editImages : item.images)!.length > 0 ? (
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
              {(editing ? editImages : item.images)!.map((img, idx) => (
                <div key={`${img.slice(0, 24)}-${idx}`} className="relative overflow-hidden rounded-lg border border-slate-200">
                  <button type="button" className="w-full" onClick={() => setPreviewImage(img)}>
                    <Image src={img} alt={`知识图片-${idx + 1}`} width={640} height={320} className="h-32 w-full object-cover" unoptimized />
                  </button>
                  {editing ? (
                    <button
                      type="button"
                      className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white"
                      onClick={() => setEditImages((prev) => prev.filter((_, i) => i !== idx))}
                    >
                      <X size={12} />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {previewImage ? (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            onClick={() => setPreviewImage(null)}
          >
            <div className="relative max-h-[90vh] w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="absolute right-2 top-2 z-10 rounded bg-black/60 p-1 text-white"
                onClick={() => setPreviewImage(null)}
              >
                <X size={16} />
              </button>
              <Image
                src={previewImage}
                alt="放大预览"
                width={1600}
                height={1000}
                className="max-h-[90vh] w-full rounded-xl object-contain"
                unoptimized
              />
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
