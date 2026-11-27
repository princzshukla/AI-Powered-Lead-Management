"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LeadFilters } from "@/components/leads/LeadFilters";
import { LeadForm } from "@/components/leads/LeadForm";
import { LeadTable } from "@/components/leads/LeadTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/States";
import { useLeads } from "@/hooks/useLeads";
import { PAGE_SIZE } from "@/lib/constants";
import type { Lead, LeadQuery, LeadStatus } from "@/lib/types";

export default function LeadsPage() {
  const { user } = useAuth();
  const [filters, setFilters] = useState<LeadQuery>({ page: 1, limit: PAGE_SIZE });
  const { data, meta, loading, error, reload, setStatus, remove } = useLeads(filters);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState<Lead | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const changeFilters = useCallback((patch: Partial<LeadQuery>) => {
    setFilters((current) => ({ ...current, ...patch }));
  }, []);
  const resetFilters = useCallback(() => setFilters({ page: 1, limit: PAGE_SIZE }), []);

  useEffect(() => {
    // The assistant dispatches this after a successful write tool call.
    const handler = () => void reload();
    window.addEventListener("leads:changed", handler);
    const channel = new BroadcastChannel("lead-agent");
    channel.onmessage = (event: MessageEvent<{ type?: string }>) => {
      if (event.data?.type === "leads:changed") handler();
    };
    return () => {
      window.removeEventListener("leads:changed", handler);
      channel.close();
    };
  }, [reload]);

  function openCreate(): void {
    setEditing(null);
    setFormOpen(true);
  }

  function openEdit(lead: Lead): void {
    setEditing(lead);
    setFormOpen(true);
  }

  async function handleStatusChange(lead: Lead, status: LeadStatus): Promise<void> {
    setBusyId(lead.id);
    setActionError(null);
    try {
      await setStatus(lead.id, status);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not update the status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(): Promise<void> {
    if (!deleting) return;
    setDeleteBusy(true);
    setActionError(null);
    try {
      await remove(deleting.id);
      setDeleting(null);
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Could not delete the lead.");
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-slate-500">
            {meta.total} {meta.total === 1 ? "lead" : "leads"}
            {user?.role === "AGENT" ? " assigned to you" : " in your pipeline"}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          + Add lead
        </button>
      </div>

      <LeadFilters filters={filters} onChange={changeFilters} onReset={resetFilters} />

      {actionError && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{actionError}</div>
      )}

      {loading ? (
        <LoadingState label="Loading leads…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void reload()} />
      ) : data.length === 0 ? (
        <EmptyState
          title="No leads found"
          message="Try changing your filters, or add a new lead to get started."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <LeadTable
            leads={data}
            canDelete={user?.role === "ADMIN"}
            busyId={busyId}
            onEdit={openEdit}
            onDelete={setDeleting}
            onStatusChange={(lead, status) => void handleStatusChange(lead, status)}
          />
          <div className="flex items-center justify-between text-sm text-slate-600">
            <span>
              Page {meta.page} of {Math.max(meta.totalPages, 1)} · {meta.total} total
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={meta.page <= 1}
                onClick={() => changeFilters({ page: meta.page - 1 })}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={meta.page >= meta.totalPages}
                onClick={() => changeFilters({ page: meta.page + 1 })}
                className="rounded-lg border border-slate-300 px-3 py-1.5 font-medium hover:bg-slate-50 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}

      <LeadForm
        open={formOpen}
        lead={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => setFormOpen(false)}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Delete lead"
        message={`Delete ${deleting?.name ?? "this lead"}? This cannot be undone.`}
        busy={deleteBusy}
        onClose={() => setDeleting(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
