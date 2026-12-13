"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { catalog, learningPaths, setupCatalog } from "@/lib/linux-lab/catalog";
import { LabTerminal } from "../linux-lab/terminal";

const progressKey = "rankcore-linux-lab-progress-v1";
const catalogPath = "/linux-simulator";

function getSavedProgress() {
  try {
    return window.localStorage.getItem(progressKey) ?? "[]";
  } catch {
    return "[]";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(progressKey, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(progressKey, listener);
  };
}

function parseProgress(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((id): id is string => typeof id === "string");
    }
  } catch {
    // Corrupted data should not prevent the catalog from loading.
  }
  return [];
}

function saveCompletion(id: string) {
  try {
    const completed = new Set(parseProgress(getSavedProgress()));
    completed.add(id);
    window.localStorage.setItem(progressKey, JSON.stringify([...completed]));
    window.dispatchEvent(new Event(progressKey));
  } catch {
    // The lab still grades exercises when browser storage is disabled.
  }
}

function lessonUrl(id: string) {
  return `${catalogPath}?lab=${id}#workspace`;
}

export function LinuxLabCatalog({ selected }: { selected?: string }) {
  const [query, setQuery] = useState("");
  const [path, setPath] = useState("");
  const [status, setStatus] = useState("");
  const saved = useSyncExternalStore(subscribe, getSavedProgress, () => "[]");
  const completed = new Set(parseProgress(saved));
  const lesson = catalog.find((lab) => lab.id === selected);
  const playground = selected === "playground";

  if (lesson || playground) {
    const pathLabs = lesson ? catalog.filter((lab) => lab.path === lesson.path) : [];
    const position = pathLabs.findIndex((lab) => lab.id === lesson?.id);
    const next = pathLabs[position + 1];
    return (
      <section id="workspace" className="mt-8 scroll-mt-24 border-t border-line pt-6" aria-labelledby="workspace-title">
        <Link className="text-sm font-semibold text-blue underline" href={catalogPath}>Back to all labs</Link>
        <h2 id="workspace-title" className="mt-4 text-3xl">
          {lesson?.title ?? "Linux playground"}
        </h2>
        {lesson ? (
          <>
            <p className="mt-2 text-sm text-muted">
              {learningPaths.find((item) => item.id === lesson.path)?.name}
              {" · "}Lab {position + 1} of {pathLabs.length}
              {completed.has(lesson.id) && " · Completed"}
            </p>
            <p className="mt-2 text-sm text-muted">Commands to practice{" "}
              {lesson.commands.map((command) => <code key={command} className="mr-2 text-[#99f0c4]">{command}</code>)}
            </p>
          </>
        ) : <p className="mt-2 text-muted">Open a shell and run any command available in the guest.</p>}
        <LabTerminal
          key={selected}
          lesson={lesson}
          playground={playground}
          setup={lesson ? setupCatalog : undefined}
          onComplete={lesson ? () => saveCompletion(lesson.id) : undefined}
        />
        {next && (
          <Link href={lessonUrl(next.id)} prefetch={false} className="btn mt-5">
            Next lab · {next.title}
          </Link>
        )}
      </section>
    );
  }

  const search = query.trim().toLowerCase();
  const visible = catalog.filter((lab) => {
    const pathName = learningPaths.find((item) => item.id === lab.path)?.name;
    return (!path || lab.path === path) &&
      (!status || completed.has(lab.id) === (status === "completed")) &&
      (!search || [lab.title, lab.area, pathName, ...lab.commands].join(" ").toLowerCase().includes(search));
  });
  const completedCount = catalog.filter((lab) => completed.has(lab.id)).length;

  return (
    <>
      <section className="mt-8 rounded-xl border border-line bg-panel px-5 py-5 sm:flex sm:items-center sm:justify-between sm:gap-5" aria-labelledby="playground-title">
        <div>
          <h2 id="playground-title" className="text-xl">Linux playground</h2>
          <p className="mt-1 text-sm text-muted">Practice your own commands in an open terminal.</p>
        </div>
        <Link href={lessonUrl("playground")} prefetch={false} className="btn btn-ghost mt-4 shrink-0 sm:mt-0">Open terminal</Link>
      </section>

      <section className="mt-10" aria-labelledby="paths-title">
        <h2 id="paths-title" className="text-2xl">Learning paths</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {learningPaths.map((item) => {
            const labs = catalog.filter((lab) => lab.path === item.id);
            const done = labs.filter((lab) => completed.has(lab.id)).length;
            return (
              <button
                type="button"
                key={item.id}
                aria-pressed={path === item.id}
                className="card grid gap-2 p-4 text-left hover:border-blue aria-pressed:border-blue aria-pressed:bg-[#18233b]"
                onClick={() => setPath(path === item.id ? "" : item.id)}
              >
                <strong>{item.name}</strong>
                <span className="text-sm text-muted">{item.description}</span>
                <span className="text-sm text-blue">{done} / {labs.length} completed</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="catalog-title">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="catalog-title" className="text-2xl">Practice labs</h2>
          <p className="text-sm text-muted">{completedCount} / {catalog.length} completed in this browser</p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <label className="field">
            Search labs
            <input className="input" type="search" placeholder="Try grep, files, or scripting" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <label className="field">
            Learning path
            <select className="input" value={path} onChange={(event) => setPath(event.target.value)}>
              <option value="">All paths</option>
              {learningPaths.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="field">
            Progress
            <select className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All labs</option>
              <option value="incomplete">To do</option>
              <option value="completed">Completed</option>
            </select>
          </label>
        </div>
        <p className="mt-4 text-sm text-muted" role="status">
          {visible.length ? `${visible.length} ${visible.length === 1 ? "lab" : "labs"}` : "No labs match your search and filters."}
        </p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((lab) => (
            <li key={lab.id} className="card flex flex-col items-start gap-3 p-4">
              <div className="flex w-full flex-wrap justify-between gap-2 text-xs">
                <span className="text-muted">{lab.area}</span>
                {completed.has(lab.id) && <span className="text-[#99f0c4]">Completed</span>}
              </div>
              <h3 className="text-lg">{lab.title}</h3>
              <p className="flex flex-wrap gap-2 text-sm text-muted">
                {lab.commands.map((command) => <code key={command}>{command}</code>)}
              </p>
              <Link href={lessonUrl(lab.id)} prefetch={false} aria-label={`Start lab: ${lab.title}`} className="btn btn-ghost mt-auto">Start lab</Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
