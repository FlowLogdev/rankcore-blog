"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/auth/actions";

type Field = { name: string; label: string; type: string; autoComplete?: string; required?: boolean; minLength?: number };

export function AuthForm({
  action,
  fields,
  submit,
  hidden = {},
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  hidden?: Record<string, string>;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  if (state?.message) {
    return <p role="status" className="rounded-md border border-[#2e4a7a] bg-[#101a2e] p-4 text-sm text-[#cfdcff]">{state.message}</p>;
  }
  return (
    <form action={formAction} className="grid gap-4">
      {Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => (
        <label key={f.name} className="field">
          {f.label}
          <input className="input" name={f.name} type={f.type} autoComplete={f.autoComplete} required={f.required ?? true} minLength={f.minLength} />
        </label>
      ))}
      {state?.error && <p role="alert" className="text-sm text-[#ffb4c0]">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "Please wait…" : submit}</button>
    </form>
  );
}

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <div className="shell grid place-items-center py-16">
      <div className="card w-full max-w-md p-7">
        <h1 className="text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}
