"use client";
import { useActionState } from "react";
import { issueBook, uploadMaster } from "./actions";
export function IssueForm() {
  const [message, action, pending] = useActionState(issueBook, "");
  return (
    <form action={action} className="grid gap-4">
      <label className="field">
        Order or print-copy reference
        <input
          name="order"
          required
          maxLength={120}
          autoComplete="off"
          className="input"
        />
      </label>
      <button disabled={pending} className="btn justify-self-start">
        {pending ? "Retrieving code…" : "Issue or recover code"}
      </button>
      {message && (
        <output className="break-all rounded-lg border border-line p-4 font-mono">
          {message}
        </output>
      )}
    </form>
  );
}

export function MasterForm() {
  const [message, action, pending] = useActionState(uploadMaster, "");
  return (
    <form action={action} className="mt-8 grid gap-4 border-t border-line pt-6">
      <h2 className="text-xl">Private book master</h2>
      <label className="field">
        PDF with an empty code field on page 5
        <input required type="file" name="pdf" accept="application/pdf" />
      </label>
      <button disabled={pending} className="btn btn-ghost justify-self-start">
        {pending ? "Uploading…" : "Save private master"}
      </button>
      {message && <output>{message}</output>}
    </form>
  );
}
