"use client";

import { useState, useRef, useEffect } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

type Priority = "high" | "medium" | "low";
type Category = "work" | "private" | "other";
type StatusFilter = "all" | "active" | "done";

interface Task {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
  priority: Priority;
  deadline?: string;
  category: Category;
  removing?: boolean;
}

// ─── Config ──────────────────────────────────────────────────────────────────

const PRI: Record<Priority, { label: string; badge: string; leftBorder: string }> = {
  high:   { label: "高",  badge: "bg-rose-100 text-rose-600 border border-rose-200",   leftBorder: "border-l-rose-400" },
  medium: { label: "中",  badge: "bg-amber-100 text-amber-600 border border-amber-200", leftBorder: "border-l-amber-400" },
  low:    { label: "低",  badge: "bg-sky-100 text-sky-600 border border-sky-200",       leftBorder: "border-l-sky-300" },
};

const CAT: Record<Category, { label: string; badge: string; leftBorder: string }> = {
  work:    { label: "仕事",         badge: "bg-violet-100 text-violet-600", leftBorder: "border-l-violet-400" },
  private: { label: "プライベート", badge: "bg-emerald-100 text-emerald-700", leftBorder: "border-l-emerald-500" },
  other:   { label: "その他",       badge: "bg-slate-100 text-slate-500",   leftBorder: "border-l-slate-300" },
};

const STORAGE_KEY = "todo_tasks_v2";

function genId() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function deadlineInfo(deadline?: string) {
  if (!deadline) return null;
  const d = new Date(deadline + "T00:00:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.floor((d.getTime() - today.getTime()) / 86400000);
  if (diff < 0)  return { text: "期限切れ", cls: "text-rose-500 font-semibold" };
  if (diff === 0) return { text: "今日まで", cls: "text-orange-500 font-medium" };
  if (diff === 1) return { text: "明日まで", cls: "text-amber-500" };
  return { text: `${d.getMonth() + 1}/${d.getDate()} まで`, cls: "text-slate-400" };
}

// ─── Circular Progress ───────────────────────────────────────────────────────

function CircularProgress({ done, total }: { done: number; total: number }) {
  const pct = total === 0 ? 0 : done / total;
  const r = 38;
  const circ = 2 * Math.PI * r;
  const dash = pct * circ;

  return (
    <div className="relative w-28 h-28 flex items-center justify-center">
      <svg className="absolute inset-0" viewBox="0 0 96 96">
        <defs>
          <linearGradient id="pGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>
        {/* Track */}
        <circle cx="48" cy="48" r={r} fill="none" stroke="#d1fae5" strokeWidth="9" />
        {/* Progress */}
        <circle
          cx="48" cy="48" r={r}
          fill="none"
          stroke="url(#pGrad)"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 48 48)"
          style={{ transition: "stroke-dasharray 0.7s cubic-bezier(0.4,0,0.2,1)" }}
        />
      </svg>
      <div className="flex flex-col items-center leading-none">
        <span className="text-2xl font-bold text-emerald-700">{Math.round(pct * 100)}</span>
        <span className="text-xs text-emerald-500 mt-0.5">%</span>
      </div>
    </div>
  );
}

// ─── Chip Button ─────────────────────────────────────────────────────────────

function Chip({
  active, activeClass, onClick, children,
}: {
  active: boolean;
  activeClass: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 text-xs rounded-full font-medium transition-all duration-150 ${
        active ? activeClass : "bg-slate-100 text-slate-400 hover:text-slate-600"
      }`}
    >
      {children}
    </button>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [mounted, setMounted] = useState(false);
  const [newTaskId, setNewTaskId] = useState<string | null>(null);

  // Form state
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [category, setCategory] = useState<Category>("work");
  const [deadline, setDeadline] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filters
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [catFilter, setCatFilter] = useState<Category | "all">("all");
  const [priFilter, setPriFilter] = useState<Priority | "all">("all");

  // Hydration from localStorage
  useEffect(() => {
    try {
      const s = localStorage.getItem(STORAGE_KEY);
      if (s) setTasks(JSON.parse(s));
    } catch {}
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks, mounted]);

  // ── Actions ──────────────────────────────────────────────────────────────

  function addTask() {
    const t = text.trim();
    if (!t) return;
    const id = genId();
    setTasks(prev => [
      { id, text: t, done: false, createdAt: Date.now(), priority, category, deadline: deadline || undefined },
      ...prev,
    ]);
    setNewTaskId(id);
    setTimeout(() => setNewTaskId(null), 600);
    setText("");
    setDeadline("");
    setPriority("medium");
    setCategory("work");
    setFormOpen(false);
  }

  function toggleTask(id: string) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  }

  function deleteTask(id: string) {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, removing: true } : t));
    setTimeout(() => setTasks(prev => prev.filter(t => t.id !== id)), 300);
  }

  function openForm() {
    setFormOpen(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  // ── Filtering ─────────────────────────────────────────────────────────────

  const visible = tasks.filter(t => {
    if (t.removing) return true;
    if (statusFilter === "active" && t.done) return false;
    if (statusFilter === "done" && !t.done) return false;
    if (catFilter !== "all" && t.category !== catFilter) return false;
    if (priFilter !== "all" && t.priority !== priFilter) return false;
    return true;
  });

  const doneCount = tasks.filter(t => t.done).length;
  const total = tasks.length;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-4 py-12">
      <div className="max-w-lg mx-auto space-y-4">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-sm border border-emerald-100 p-6">
          <div className="flex items-center gap-6">
            <CircularProgress done={doneCount} total={total} />
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-slate-800 tracking-tight">ToDoリスト</h1>
              <p className="text-sm text-slate-400 mt-0.5 font-light">
                {total === 0
                  ? "タスクを追加しましょう"
                  : `${total}件中 ${doneCount}件完了`}
              </p>
              {/* Category summary badges */}
              <div className="flex gap-2 mt-3 flex-wrap">
                {(["work", "private", "other"] as Category[]).map(c => {
                  const count = tasks.filter(t => t.category === c && !t.done).length;
                  if (!count) return null;
                  return (
                    <span key={c} className={`text-xs px-2 py-0.5 rounded-full font-medium ${CAT[c].badge}`}>
                      {CAT[c].label} {count}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mini stats */}
          {total > 0 && (
            <div className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-slate-50">
              {[
                { label: "合計", value: total, color: "text-slate-600" },
                { label: "未完了", value: total - doneCount, color: "text-emerald-600" },
                { label: "完了", value: doneCount, color: "text-slate-400" },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Add Form ────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-3xl shadow-sm border border-emerald-100 overflow-hidden">
          {!formOpen ? (
            <button
              onClick={openForm}
              className="w-full flex items-center gap-3 px-6 py-4 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors duration-150 group"
            >
              <span className="w-6 h-6 rounded-full bg-emerald-100 group-hover:bg-emerald-200 flex items-center justify-center text-emerald-600 text-xl leading-none font-light transition-colors">
                +
              </span>
              <span className="text-sm">新しいタスクを追加...</span>
            </button>
          ) : (
            <div className="p-5 space-y-4 form-expand">
              {/* Text */}
              <input
                ref={inputRef}
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addTask()}
                placeholder="タスクを入力..."
                maxLength={100}
                className="w-full text-sm text-slate-700 placeholder:text-slate-300 bg-emerald-50 rounded-xl px-4 py-3 outline-none border-2 border-transparent focus:border-emerald-300 transition-colors"
              />

              {/* Category */}
              <div>
                <p className="text-xs text-slate-400 mb-2 font-medium tracking-wide uppercase">カテゴリ</p>
                <div className="flex gap-2">
                  {(["work", "private", "other"] as Category[]).map(c => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      className={`flex-1 py-2 text-xs rounded-xl font-medium border-2 transition-all duration-150 ${
                        category === c
                          ? `${CAT[c].badge} border-current`
                          : "border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-500"
                      }`}
                    >
                      {CAT[c].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Priority */}
              <div>
                <p className="text-xs text-slate-400 mb-2 font-medium tracking-wide uppercase">優先度</p>
                <div className="flex gap-2">
                  {(["high", "medium", "low"] as Priority[]).map(p => (
                    <button
                      key={p}
                      onClick={() => setPriority(p)}
                      className={`flex-1 py-2 text-xs rounded-xl font-medium border-2 transition-all duration-150 ${
                        priority === p
                          ? `${PRI[p].badge} border-current`
                          : "border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-500"
                      }`}
                    >
                      {PRI[p].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Deadline */}
              <div>
                <p className="text-xs text-slate-400 mb-2 font-medium tracking-wide uppercase">締め切り日（任意）</p>
                <input
                  type="date"
                  value={deadline}
                  onChange={e => setDeadline(e.target.value)}
                  min={today}
                  className="w-full text-sm text-slate-600 bg-emerald-50 rounded-xl px-4 py-2.5 outline-none border-2 border-transparent focus:border-emerald-300 transition-colors"
                />
              </div>

              {/* Action buttons */}
              <div className="flex gap-2 pt-1">
                <button
                  onClick={() => { setFormOpen(false); setText(""); setDeadline(""); }}
                  className="flex-1 py-2.5 text-sm text-slate-400 hover:text-slate-600 rounded-xl border-2 border-slate-200 hover:border-slate-300 transition-colors"
                >
                  キャンセル
                </button>
                <button
                  onClick={addTask}
                  disabled={!text.trim()}
                  className="flex-1 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150 shadow-sm shadow-emerald-200"
                >
                  追加する
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ── Filters ─────────────────────────────────────────────────────── */}
        {total > 0 && (
          <div className="bg-white rounded-3xl shadow-sm border border-emerald-100 p-4 space-y-3">
            {/* Status tabs */}
            <div className="flex gap-1 bg-slate-50 rounded-xl p-1">
              {(["all", "active", "done"] as StatusFilter[]).map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 ${
                    statusFilter === s
                      ? "bg-emerald-600 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-600"
                  }`}
                >
                  {s === "all" ? "すべて" : s === "active" ? "未完了" : "完了済み"}
                </button>
              ))}
            </div>

            {/* Category chips */}
            <div className="flex gap-1.5 flex-wrap">
              <Chip
                active={catFilter === "all"}
                activeClass="bg-slate-700 text-white"
                onClick={() => setCatFilter("all")}
              >
                全カテゴリ
              </Chip>
              {(["work", "private", "other"] as Category[]).map(c => (
                <Chip
                  key={c}
                  active={catFilter === c}
                  activeClass={`${CAT[c].badge} ring-1 ring-current`}
                  onClick={() => setCatFilter(c)}
                >
                  {CAT[c].label}
                </Chip>
              ))}
            </div>

            {/* Priority chips */}
            <div className="flex gap-1.5 flex-wrap">
              <Chip
                active={priFilter === "all"}
                activeClass="bg-slate-700 text-white"
                onClick={() => setPriFilter("all")}
              >
                全優先度
              </Chip>
              {(["high", "medium", "low"] as Priority[]).map(p => (
                <Chip
                  key={p}
                  active={priFilter === p}
                  activeClass={`${PRI[p].badge} ring-1 ring-current`}
                  onClick={() => setPriFilter(p)}
                >
                  優先度：{PRI[p].label}
                </Chip>
              ))}
            </div>
          </div>
        )}

        {/* ── Task List ───────────────────────────────────────────────────── */}
        <div className="space-y-2">
          {visible.length === 0 && (
            <div className="text-center py-16">
              <p className="text-5xl mb-3">{statusFilter === "done" ? "🎉" : "📋"}</p>
              <p className="text-sm text-slate-300 font-light">
                {statusFilter === "done"
                  ? "完了したタスクはありません"
                  : statusFilter === "active"
                  ? "未完了のタスクはありません"
                  : "タスクを追加してみましょう"}
              </p>
            </div>
          )}

          {visible.map(task => {
            const dl = deadlineInfo(task.deadline);
            const isNew = task.id === newTaskId;
            return (
              <div
                key={task.id}
                className={`group bg-white rounded-2xl shadow-sm border border-emerald-50 border-l-4 ${CAT[task.category].leftBorder} px-4 py-3.5 transition-all duration-200 hover:shadow-md ${
                  task.removing ? "task-exit" : isNew ? "task-enter" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleTask(task.id)}
                    aria-label={task.done ? "未完了に戻す" : "完了にする"}
                    className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                      task.done
                        ? "bg-emerald-500 border-emerald-500 check-pop"
                        : "border-slate-300 hover:border-emerald-400"
                    }`}
                  >
                    {task.done && (
                      <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm leading-relaxed transition-all duration-300 ${
                      task.done ? "line-through text-slate-300" : "text-slate-700"
                    }`}>
                      {task.text}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CAT[task.category].badge}`}>
                        {CAT[task.category].label}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRI[task.priority].badge}`}>
                        {PRI[task.priority].label}
                      </span>
                      {dl && (
                        <span className={`text-xs flex items-center gap-0.5 ${dl.cls}`}>
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" strokeLinecap="round" strokeLinejoin="round" />
                            <line x1="16" y1="2" x2="16" y2="6" strokeLinecap="round" />
                            <line x1="8" y1="2" x2="8" y2="6" strokeLinecap="round" />
                            <line x1="3" y1="10" x2="21" y2="10" strokeLinecap="round" />
                          </svg>
                          {dl.text}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Delete */}
                  <button
                    onClick={() => deleteTask(task.id)}
                    aria-label="削除"
                    className="flex-shrink-0 opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-400 hover:bg-rose-50 transition-all duration-150"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Clear done ──────────────────────────────────────────────────── */}
        {doneCount > 0 && (
          <div className="text-center pb-4">
            <button
              onClick={() => setTasks(prev => prev.filter(t => !t.done))}
              className="text-xs text-slate-300 hover:text-rose-400 transition-colors font-light"
            >
              完了済みをすべて削除
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
