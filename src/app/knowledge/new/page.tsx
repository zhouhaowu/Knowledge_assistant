"use client";

import AppShell from "@/components/app-shell";
import BackButton from "@/components/back-button";
import { useRequireAuth } from "@/components/auth-guard";
import LoadingScreen from "@/components/loading-screen";
import { generateEmbeddingWithModel, generateSummaryAndTagsWithModel } from "@/lib/ai";
import { saveKnowledgeItem } from "@/lib/storage";
import { SourceType } from "@/lib/types";
import { ImagePlus, Link2, Type, Upload, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChangeEvent, ClipboardEvent, FormEvent, useRef, useState } from "react";

export default function NewKnowledgePage() {
  const { session, loading } = useRequireAuth();
  const router = useRouter();
  const [sourceType, setSourceType] = useState<SourceType>("text");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const appendImageFiles = (files: File[]) => {
    files.forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        if (typeof dataUrl === "string") {
          setImages((prev) => [...prev, dataUrl]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const insertTextAtCursor = (text: string) => {
    const el = contentRef.current;
    if (!el) {
      setRawContent((prev) => `${prev}${text}`);
      return;
    }

    const start = el.selectionStart ?? rawContent.length;
    const end = el.selectionEnd ?? rawContent.length;
    const next = `${rawContent.slice(0, start)}${text}${rawContent.slice(end)}`;
    setRawContent(next);

    requestAnimationFrame(() => {
      const pos = start + text.length;
      el.focus();
      el.setSelectionRange(pos, pos);
    });
  };

  if (loading) return <LoadingScreen />;
  if (!session) return null;

  const onPasteContent = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(e.clipboardData.items || []);
    const imageFiles = items
      .filter((it) => it.type.startsWith("image/"))
      .map((it) => it.getAsFile())
      .filter((f): f is File => Boolean(f));

    if (imageFiles.length === 0) return;
    e.preventDefault();

    const mark = `\n[已粘贴图片 ${images.length + 1}]\n`;
    insertTextAtCursor(mark);
    appendImageFiles(imageFiles);
  };

  const onChooseImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return;
    appendImageFiles(files);
    e.target.value = "";
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (!rawContent.trim() && images.length === 0) {
      setFormError("请至少输入文本或粘贴一张图片。");
      return;
    }
    setSubmitting(true);
    try {
      const content = rawContent || title;
      const [ai, embedding] = await Promise.all([
        generateSummaryAndTagsWithModel(content, session.userId),
        generateEmbeddingWithModel(content, session.userId),
      ]);
      const item = saveKnowledgeItem({
        userId: session.userId,
        title,
        sourceType,
        sourceUrl: sourceType === "url" ? sourceUrl : undefined,
        rawContent,
        images,
        status: "processed",
        isStarred: false,
        tags: ai.autoTags,
        embedding: embedding ?? undefined,
        summaryShort: ai.summaryShort,
        summaryBullets: ai.summaryBullets,
        notes: "",
      });
      router.push(`/knowledge/${item.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell email={session.email}>
      <form className="space-y-4 rounded-2xl border border-white/70 bg-white/85 p-6 shadow-sm backdrop-blur" onSubmit={submit}>
        <BackButton fallbackHref="/knowledge" />
        <h2 className="text-xl font-semibold">新建知识条目</h2>
        <p className="text-sm text-slate-500">支持文本与链接导入，保存后自动生成摘要和标签。</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 ${sourceType === "text" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-300 bg-white"}`}
            onClick={() => setSourceType("text")}
          >
            <Type size={15} />
            文本
          </button>
          <button
            type="button"
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 ${sourceType === "url" ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-300 bg-white"}`}
            onClick={() => setSourceType("url")}
          >
            <Link2 size={15} />
            链接
          </button>
        </div>
        <input
          required
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
          placeholder="标题"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {sourceType === "url" ? (
          <input
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            placeholder="来源 URL（https://...）"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
          />
        ) : null}
        <textarea
          ref={contentRef}
          className="min-h-[240px] w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
          placeholder="粘贴内容或笔记（支持在此输入框直接 Ctrl+V 粘贴图片）"
          value={rawContent}
          onChange={(e) => setRawContent(e.target.value)}
          onPaste={onPasteContent}
        />
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
          <p className="inline-flex items-center gap-1.5 text-sm text-slate-600">
            <ImagePlus size={15} />
            已支持正文框直接粘贴图片；也可点击按钮选择本地图片
          </p>
          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
            <Upload size={14} />
            选择图片
            <input type="file" accept="image/*" multiple className="hidden" onChange={onChooseImages} />
          </label>
          {images.length > 0 ? (
            <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
              {images.map((img, idx) => (
                <div key={`${img.slice(0, 24)}-${idx}`} className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <Image src={img} alt={`粘贴图片-${idx + 1}`} width={320} height={160} className="h-24 w-full object-cover" unoptimized />
                  <button
                    type="button"
                    className="absolute right-1 top-1 rounded bg-black/60 p-1 text-white"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        {formError ? <p className="text-sm text-rose-600">{formError}</p> : null}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2.5 font-medium text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "处理中..." : "保存并自动加工"}
        </button>
        <p className="text-xs text-slate-500">提示：链接导入建议补充一段摘要，问答命中会更稳定。</p>
      </form>
    </AppShell>
  );
}
