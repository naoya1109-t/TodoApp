"use client";

import { useState, useRef, useEffect } from "react";

type Task = {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
};

const STORAGE_KEY = "todo_tasks";

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

export default function Home() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "done">("all");
  const inputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch {
        // ignore parse errors
      }
    }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  }, [tasks, mounted]);

  function addTask() {
    const text = input.trim();
    if (!text) return;
    setTasks((prev) => [
      { id: generateId(), text, done: false, createdAt: Date.now() },
      ...prev,
    ]);
    setInput("");
    inputRef.current?.focus();
  }

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
    );
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") addTask();
  }

  const filtered = tasks.filter((t) => {
    if (filter === "active") return !t.done;
    if (filter === "done") return t.done;
    return true;
  });

  const doneCount = tasks.filter((t) => t.done).length;
  const totalCount = tasks.length;

  return (
    <main className="min-h-screen flex flex-col items-center px-4 py-16">
      {/* Header */}
      <div className="w-full max-w-md mb-10 text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <span className="text-2xl">✓</span>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-800">
            ToDoリスト
          </h1>
        </div>
        {totalCount > 0 && (
          <p className="text-sm text-slate-400 font-light">
            {totalCount}件中{doneCount}件完了
          </p>
        )}
      </div>

      {/* Input */}
      <div className="w-full max-w-md mb-6">
        <div className="flex gap-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-2">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="新しいタスクを入力..."
            maxLength={100}
            className="flex-1 px-3 py-2 text-sm bg-transparent outline-none placeholder:text-slate-300 text-slate-700"
          />
          <button
            onClick={addTask}
            disabled={!input.trim()}
            className="px-5 py-2 bg-slate-800 text-white text-sm font-medium rounded-xl disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-700 active:scale-95 transition-all duration-150"
          >
            追加
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      {totalCount > 0 && (
        <div className="w-full max-w-md mb-4">
          <div className="flex gap-1 bg-white rounded-xl border border-slate-100 p-1 shadow-sm">
            {(["all", "active", "done"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-1.5 text-xs font-medium rounded-lg transition-all duration-150 ${
                  filter === f
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                {f === "all" ? "すべて" : f === "active" ? "未完了" : "完了済み"}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Task list */}
      <div className="w-full max-w-md space-y-2">
        {filtered.length === 0 && (
          <div className="text-center py-16 text-slate-300">
            <p className="text-4xl mb-3">
              {filter === "done" ? "🎉" : "📝"}
            </p>
            <p className="text-sm font-light">
              {filter === "done"
                ? "完了したタスクはありません"
                : filter === "active"
                ? "未完了のタスクはありません"
                : "タスクを追加してみましょう"}
            </p>
          </div>
        )}

        {filtered.map((task) => (
          <div
            key={task.id}
            className="task-enter flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 shadow-sm border border-slate-100 group transition-all duration-200 hover:shadow-md"
          >
            {/* Checkbox */}
            <button
              onClick={() => toggleTask(task.id)}
              className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all duration-200 ${
                task.done
                  ? "bg-emerald-500 border-emerald-500"
                  : "border-slate-300 hover:border-slate-400"
              }`}
              aria-label={task.done ? "未完了に戻す" : "完了にする"}
            >
              {task.done && (
                <svg
                  className="w-2.5 h-2.5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </button>

            {/* Text */}
            <span
              className={`flex-1 text-sm leading-relaxed transition-all duration-200 ${
                task.done ? "line-through text-slate-300" : "text-slate-700"
              }`}
            >
              {task.text}
            </span>

            {/* Delete */}
            <button
              onClick={() => deleteTask(task.id)}
              className="flex-shrink-0 opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-400 hover:bg-rose-50 transition-all duration-150"
              aria-label="削除"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Clear done */}
      {doneCount > 0 && (
        <div className="w-full max-w-md mt-6 text-center">
          <button
            onClick={() => setTasks((prev) => prev.filter((t) => !t.done))}
            className="text-xs text-slate-300 hover:text-rose-400 transition-colors duration-150 font-light"
          >
            完了済みをすべて削除
          </button>
        </div>
      )}
    </main>
  );
}
