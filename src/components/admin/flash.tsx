export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  if (typeof sp.error === "string")
    return <p role="alert" className="mb-6 rounded-md border border-[#6b2a38] bg-[#2a1219] px-4 py-3 text-sm text-[#ffb4c0]">{sp.error}</p>;
  if (sp.saved) return <p role="status" className="mb-6 rounded-md border border-[#2e4a7a] bg-[#101a2e] px-4 py-3 text-sm text-[#cfdcff]">Saved.</p>;
  return null;
}

export function StatusPill({ status }: { status: string }) {
  return status === "published" ? (
    <span className="rounded bg-[#123326] px-2 py-0.5 text-xs text-[#8ff0c0]">Published</span>
  ) : (
    <span className="rounded bg-[#2a2a16] px-2 py-0.5 text-xs text-yellow-200">Draft</span>
  );
}
