"use client";

import { useState } from "react";

function pretty(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}

function CollapsibleCard({
  label,
  title,
  body,
  tone,
}: {
  label: string;
  title: string;
  body: string;
  tone: "call" | "result";
}) {
  const [open, setOpen] = useState(false);
  const colors =
    tone === "call"
      ? "border-violet-200 bg-violet-50 text-violet-800"
      : "border-slate-200 bg-slate-50 text-slate-700";

  return (
    <div className={`rounded-lg border ${colors}`}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium"
        aria-expanded={open}
      >
        <span className="truncate">
          {label}: <span className="font-semibold">{title}</span>
        </span>
        <span className="shrink-0 text-[10px]">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <pre className="max-h-60 overflow-auto border-t border-current/10 px-3 py-2 font-mono text-[11px] leading-relaxed">
          {pretty(body)}
        </pre>
      )}
    </div>
  );
}

export function ToolCallCard({ name, args }: { name: string; args: string }) {
  return <CollapsibleCard label="Tool call" title={name} body={args} tone="call" />;
}

export function ToolResultCard({ content }: { content: string }) {
  let title = "result";
  try {
    const parsed = JSON.parse(content) as { result?: { ok?: boolean; error?: string } };
    title = parsed.result?.ok === false ? "failed" : "ok";
  } catch {
    // Keep the fallback title.
  }
  return <CollapsibleCard label="Tool result" title={title} body={content} tone="result" />;
}
