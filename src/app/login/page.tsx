"use client";

import { loginUser, registerUser } from "@/lib/storage";
import { Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (mode === "login") loginUser(email, password);
      else registerUser(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_#c7d2fe,_#f8fafc_45%)] px-4">
      <div className="w-full max-w-md rounded-3xl border border-white/70 bg-white/90 p-8 shadow-lg backdrop-blur">
        <div className="mb-6">
          <h1 className="mb-2 inline-flex items-center gap-2 text-3xl font-bold tracking-tight">
            <span className="rounded-lg bg-indigo-50 p-1.5 text-indigo-600">
              <Sparkles size={18} />
            </span>
            个人知识库
          </h1>
          <p className="text-sm text-slate-600">收集、整理、检索、复盘你的知识资产</p>
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-sm">
          <button
            className={`rounded-lg py-1.5 ${mode === "login" ? "bg-white shadow-sm" : "text-slate-600"}`}
            onClick={() => setMode("login")}
            type="button"
          >
            登录
          </button>
          <button
            className={`rounded-lg py-1.5 ${mode === "register" ? "bg-white shadow-sm" : "text-slate-600"}`}
            onClick={() => setMode("register")}
            type="button"
          >
            注册
          </button>
        </div>

        <form className="space-y-3" onSubmit={submit}>
          <input
            type="email"
            placeholder="邮箱"
            required
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="password"
            placeholder="密码"
            required
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none ring-blue-100 focus:ring"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <button className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 py-2.5 font-medium text-white shadow-sm hover:opacity-95" type="submit">
            {mode === "login" ? "登录" : "创建账号"}
          </button>
        </form>
      </div>
    </div>
  );
}
