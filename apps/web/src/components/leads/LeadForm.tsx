"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { apiFetch, ApiError } from "@/lib/api";
import { LEAD_STATUSES, PROPERTY_TYPES } from "@/lib/constants";
import type { Lead, LeadInput, LeadStatus } from "@/lib/types";

interface FormState {
  name: string;
  email: string;
  phone: string;
  source: string;
  propertyType: string;
  budget: string;
  location: string;
  status: LeadStatus;
  notes: string;
}

const emptyForm: FormState = {
  name: "",
  email: "",
  phone: "",
  source: "Website",
  propertyType: "2 BHK",
  budget: "",
  location: "",
  status: "NEW",
  notes: "",
};

function fromLead(lead: Lead | null): FormState {
  if (!lead) return emptyForm;
  return {
    name: lead.name,
    email: lead.email,
    phone: lead.phone,
    source: lead.source,
    propertyType: lead.propertyType,
    budget: String(lead.budget),
    location: lead.location,
    status: lead.status,
    notes: lead.notes ?? "",
  };
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";

interface Props {
  open: boolean;
  lead: Lead | null;
  onClose: () => void;
  onSaved: () => void;
}

export function LeadForm({ open, lead, onClose, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(fromLead(lead));
      setError(null);
    }
  }, [open, lead]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const budget = Number(form.budget);
    if (!Number.isInteger(budget) || budget <= 0) {
      setError("Budget must be a positive whole number.");
      return;
    }

    const payload: LeadInput = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      source: form.source.trim(),
      propertyType: form.propertyType,
      budget,
      location: form.location.trim(),
      status: form.status,
      notes: form.notes.trim() || undefined,
    };

    setBusy(true);
    setError(null);
    try {
      await apiFetch(lead ? `/leads/${lead.id}` : "/leads", {
        method: lead ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      onSaved();
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "Could not save the lead.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} title={lead ? "Edit lead" : "Add lead"} onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-name">Name</label>
            <input id="f-name" required className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-email">Email</label>
            <input id="f-email" type="email" required className={inputClass} value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-phone">Phone</label>
            <input id="f-phone" required className={inputClass} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-source">Source</label>
            <input id="f-source" required className={inputClass} value={form.source} onChange={(e) => set("source", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-property">Property type</label>
            <select id="f-property" className={inputClass} value={form.propertyType} onChange={(e) => set("propertyType", e.target.value)}>
              {PROPERTY_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-budget">Budget (₹)</label>
            <input id="f-budget" type="number" min={1} required className={inputClass} value={form.budget} onChange={(e) => set("budget", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-location">Location</label>
            <input id="f-location" required className={inputClass} value={form.location} onChange={(e) => set("location", e.target.value)} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-status">Status</label>
            <select id="f-status" className={inputClass} value={form.status} onChange={(e) => set("status", e.target.value as LeadStatus)}>
              {LEAD_STATUSES.map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="f-notes">Notes</label>
          <textarea id="f-notes" rows={3} className={inputClass} value={form.notes} onChange={(e) => set("notes", e.target.value)} />
        </div>

        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Cancel
          </button>
          <button type="submit" disabled={busy} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
            {busy ? "Saving…" : lead ? "Save changes" : "Create lead"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
