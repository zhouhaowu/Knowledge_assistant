"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode } from "react";
import { logout } from "@/lib/storage";
import { BookOpen, BrainCircuit, Gauge, LogOut, Moon, Settings2, Sparkles } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "工作台", icon: Gauge },
  { href: "/knowledge", label: "知识库", icon: BookOpen },
  { href: "/qa", label: "AI 问答", icon: BrainCircuit },
  { href: "/review", label: "复盘", icon: Sparkles },
  { href: "/settings", label: "设置", icon: Settings2 },
];

export default function AppShell({ children, email }: { children: ReactNode; email: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains("dark");
    const nextTheme = isDark ? "light" : "dark";
    window.localStorage.setItem("pkb_theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_#e0e7ff,_#f8fafc_50%)] text-slate-900 dark:bg-[radial-gradient(circle_at_top_left,_#0f172a,_#020617_55%)] dark:text-slate-100">
      <header className="sticky top-0 z-20 border-b border-white/60 bg-white/75 backdrop-blur dark:border-slate-700/60 dark:bg-slate-900/70">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">个人知识库</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">收集 · 整理 · 检索 · 复盘</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <button
              className="rounded-xl border border-slate-300 px-2.5 py-1.5 hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
              onClick={toggleTheme}
              type="button"
              aria-label="切换主题"
            >
              <Moon size={15} />
            </button>
            <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300 md:inline-flex">{email}</span>
            <button
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 transition hover:bg-slate-100 dark:border-slate-600 dark:hover:bg-slate-800"
              onClick={() => {
                logout();
                router.push("/login");
              }}
            >
              <LogOut size={14} />
              退出登录
            </button>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-6 py-6 pb-24 md:grid-cols-[220px_1fr] md:pb-6">
        <aside className="hidden h-fit rounded-2xl border border-white/70 bg-white/80 p-3 shadow-sm backdrop-blur dark:border-slate-700 dark:bg-slate-900/75 md:block">
          <nav className="flex flex-col gap-1">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-3 py-2.5 text-sm transition ${
                    active
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm"
                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Icon size={16} />
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <main>{children}</main>
      </div>

      <nav className="fixed inset-x-4 bottom-4 z-30 rounded-2xl border border-white/70 bg-white/90 p-2 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/85 md:hidden">
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center rounded-xl py-1.5 text-[11px] ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                }`}
              >
                <Icon size={16} />
                <span className="mt-0.5">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
