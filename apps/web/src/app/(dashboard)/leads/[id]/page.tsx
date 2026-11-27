"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { StatusBadge } from "@/components/leads/StatusBadge";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { apiFetch } from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Lead, LeadActivity } from "@/lib/types";

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const [lead, setLead] = useState<Lead | null>(null);
  const [activities, setActivities] = useState<LeadActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [leadResult, activityResult] = await Promise.all([
        apiFetch<Lead>(`/leads/${params.id}`),
        apiFetch<LeadActivity[]>(`/leads/${params.id}/activities`),
      ]);
      setLead(leadResult);
      setActivities(activityResult);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load this lead.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <LoadingState label="Loading lead…" />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!lead) return null;

  return (
    <div className="space-y-6">
      <Link href="/leads" className="text-sm font-medium text-indigo-600 hover:underline">
        ← Back to leads
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{lead.name}</h1>
          <p className="mt-1 text-sm text-slate-500">Added {formatDate(lead.createdAt)}</p>
        </div>
        <StatusBadge status={lead.status} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Email", lead.email],
          ["Phone", lead.phone],
          ["Source", lead.source],
          ["Property type", lead.propertyType],
          ["Budget", formatCurrency(lead.budget)],
          ["Location", lead.location],
          ["Notes", lead.notes || "—"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-sm text-slate-800">{value}</p>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Activity</h2>
        {activities.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
            No activity recorded yet.
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">When</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">By</th>
                  <th className="px-4 py-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activities.map((activity) => (
                  <tr key={activity.id}>
                    <td className="px-4 py-3 text-slate-600">{formatDate(activity.createdAt)}</td>
                    <td className="px-4 py-3">{activity.type.replace("_", " ")}</td>
                    <td className="px-4 py-3">
                      {activity.user.name}
                      {activity.metadata?.actor === "agent" && (
                        <span className="ml-2 rounded bg-violet-100 px-2 py-0.5 text-xs text-violet-700">
                          agent
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {JSON.stringify(activity.metadata ?? {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
