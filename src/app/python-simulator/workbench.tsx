"use client";

import { useEffect, useRef, useState } from "react";
import type { lessons as simulatorLessons } from "./lessons";
import { runnerFrame } from "./runtime";


type RunState = "idle" | "loading" | "running" | "passed" | "review" | "error";

function restoreDraft(key: string, starter: string) {
  try { return localStorage.getItem(key) ?? starter; }
  catch { return starter; }
}

export function PythonWorkbench({ initialDay, lessons, paidUntil, standaloneKey }: {
  initialDay: number;
  lessons: typeof simulatorLessons;
  paidUntil: string | null;
  standaloneKey?: string;
}) {
  const storagePrefix = standaloneKey ? `rankcore:python-course:${standaloneKey}:` : "rankcore:python:";
  const progressKey = storagePrefix + "completed:v1";
  const [day, setDay] = useState(initialDay);
  const [code, setCode] = useState(lessons[initialDay].starter);
  const [completed, setCompleted] = useState<number[]>([]);
  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [state, setState] = useState<RunState>("idle");
  const [ready, setReady] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const serial = useRef(0);
  const pending = useRef<{ id: number; day: number; timer: number } | null>(null);
  const lesson = lessons[day];
  const busy = state === "loading" || state === "running";

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return;
      const message = event.data;
      if (message?.type === "python-ready") { setReady(true); return; }
      const current = pending.current;
      if (!current || message?.id !== current.id) return;
      if (message.type === "running") {
        window.clearTimeout(current.timer);
        current.timer = window.setTimeout(() => stop("The 12-second run limit was reached."), 12000);
        setState("running");
        return;
      }
      if (message.type !== "result" || typeof message.stdout !== "string" ||
          typeof message.stderr !== "string") return;
      window.clearTimeout(current.timer);
      pending.current = null;
      const stdout = message.stdout.slice(0, 24000);
      const stderr = message.stderr.slice(0, 5000);
      setOutput(stdout + stderr + (message.truncated ? "\n[Output limit reached]" : ""));
      if (!message.ok) { setState("error"); return; }
      if (stdout.trim() !== lessons[current.day].expected || message.truncated) {
        setState("review");
        return;
      }
      setState("passed");
      setCompleted((previous) => previous.includes(current.day) ? previous : [...previous, current.day]);
    }
    window.addEventListener("message", receive);
    frame.current?.contentWindow?.postMessage({ type: "hello" }, "*");
    const restore = requestAnimationFrame(() => {
      setCode(restoreDraft(storagePrefix + "day:" + initialDay, lessons[initialDay].starter));
      try {
        const saved: unknown = JSON.parse(localStorage.getItem(progressKey) ?? "[]");
        if (Array.isArray(saved)) {
          setCompleted([...new Set(saved.filter((value): value is number =>
            Number.isInteger(value) && value >= 0 && value < lessons.length))]);
        }
      } catch { /* The lab still works with browser storage disabled. */ }
    });
    return () => {
      window.removeEventListener("message", receive);
      cancelAnimationFrame(restore);
      window.clearTimeout(pending.current?.timer);
    };
  }, [initialDay, lessons, progressKey, storagePrefix]);

  useEffect(() => {
    if (!paidUntil) return;
    const check = () => { if (Date.parse(paidUntil) <= Date.now()) window.location.reload(); };
    const timer = window.setInterval(check, 30000);
    window.addEventListener("focus", check);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", check);
    };
  }, [paidUntil]);

  useEffect(() => {
    if (!completed.length) return;
    try { localStorage.setItem(progressKey, JSON.stringify(completed)); }
    catch { /* Progress remains available for this visit. */ }
  }, [completed, progressKey]);

  function stop(message: string) {
    frame.current?.contentWindow?.postMessage({ type: "stop" }, "*");
    window.clearTimeout(pending.current?.timer);
    pending.current = null;
    setOutput(message);
    setState("idle");
  }

  function updateCode(value: string) {
    try { localStorage.setItem(storagePrefix + "day:" + day, value); }
    catch { /* The editor remains usable without browser storage. */ }
    setCode(value);
  }

  function choose(index: number) {
    if (pending.current) stop("");
    setDay(index);
    setCode(restoreDraft(storagePrefix + "day:" + index, lessons[index].starter));
    setStdin("");
    setOutput("");
    setState("idle");
    const url = new URL(window.location.href);
    url.searchParams.set("day", String(index + 1));
    window.history.replaceState(null, "", url);
  }

  function run() {
    if (paidUntil && Date.parse(paidUntil) <= Date.now()) {
      window.location.reload();
      return;
    }
    if (!ready || pending.current || !frame.current?.contentWindow) return;
    const id = ++serial.current;
    pending.current = {
      id, day, timer: window.setTimeout(() => stop("Python took too long to load. Try again."), 120000),
    };
    setState("loading");
    setOutput("");
    frame.current.contentWindow.postMessage({ type: "run", id, code, stdin, pythonPackage: lesson.pythonPackage }, "*");
  }

  const status = {
    idle: "Ready to run",
    loading: "Loading Python…",
    running: "Running Python…",
    passed: "Exercise passed",
    review: "Compare your output with the exercise target.",
    error: "Python reported an error.",
  }[state];

  return (
    <section aria-label="Python practice lab" className="mt-7 grid gap-5 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <iframe ref={frame} title="Isolated Python runtime" sandbox="allow-scripts" srcDoc={runnerFrame} hidden aria-hidden="true"
        onLoad={(event) => event.currentTarget.contentWindow?.postMessage({ type: "hello" }, "*")} />
      <div className="card p-5">
        {!standaloneKey && <>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="python-day" className="font-semibold">Lesson</label>
          <span className="text-sm text-muted">{completed.length} of {lessons.length} complete</span>
        </div>
        <select id="python-day" value={day} onChange={(event) => choose(Number(event.target.value))}
          className="input mt-3 w-full min-w-0 text-sm">
          {lessons.map(({ title }, index) => (
            <option key={title} value={index}>Day {index + 1} · {title}{completed.includes(index) ? " ✓" : ""}</option>
          ))}
        </select>
        </>}
        <h2 className="mt-6 text-2xl">{lesson.title}</h2>
        <p className="mt-3 text-sm text-muted">{lesson.task}</p>
        <p className="mt-4 text-sm text-muted">Expected output</p>
        <pre className="mt-1 whitespace-pre-wrap rounded-md bg-bg px-3 py-2 text-sm text-blue">{lesson.expected}</pre>
        {!standaloneKey && <div className="mt-5 flex flex-wrap justify-between gap-2">
          <button type="button" className="btn btn-ghost disabled:opacity-40" disabled={day === 0} onClick={() => choose(day - 1)}>Previous</button>
          <button type="button" className="btn btn-ghost disabled:opacity-40" disabled={day === lessons.length - 1} onClick={() => choose(day + 1)}>Next</button>
        </div>}
      </div>
      <div className="card min-w-0 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="python-code" className="font-semibold">main.py</label>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => updateCode(lesson.starter)}>Reset code</button>
            {busy ? (
              <button type="button" className="btn" onClick={() => stop("Execution stopped.")}>Stop</button>
            ) : (
              <button type="button" className="btn disabled:opacity-50" disabled={!ready || !code.trim()} onClick={run}>Run code</button>
            )}
          </div>
        </div>
        <textarea id="python-code" value={code} onChange={(event) => updateCode(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) { event.preventDefault(); run(); }
          }}
          maxLength={20000} rows={11} spellCheck={false} autoCapitalize="off" autoCorrect="off"
          className="mt-3 block min-h-52 w-full resize-y rounded-lg border border-line bg-bg p-3 font-mono text-base sm:text-sm" />
        <details className="mt-3 text-sm text-muted">
          <summary className="cursor-pointer">Program input</summary>
          <label htmlFor="python-stdin" className="mt-3 block">One line per input() call</label>
          <textarea id="python-stdin" rows={2} value={stdin} onChange={(event) => setStdin(event.target.value)}
            maxLength={2000} spellCheck={false} className="input mt-2 block w-full font-mono" />
        </details>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base">Output</h2>
          <p role="status" className={state === "passed" ? "text-sm text-emerald-300" : "text-sm text-muted"}>{status}</p>
        </div>
        <pre aria-label="Program output" className="mt-2 min-h-20 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-line bg-bg p-3 text-sm">{output || "Run your code to see the result."}</pre>
        <p className="mt-3 text-xs text-muted">{standaloneKey ? "Your code draft is saved in this browser." : "Drafts and progress are saved in this browser. Projects that need a live server or database use local examples here."}</p>
      </div>
    </section>
  );
}
