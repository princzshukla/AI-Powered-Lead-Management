"use client";

import Link from "next/link";
import { formatCurrency } from "@/lib/format";
import { LEAD_STATUSES } from "@/lib/constants";
import type { Lead, LeadStatus } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface Props {
  leads: Lead[];
  canDelete: boolean;
  busyId?: string | null;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onStatusChange: (lead: Lead, status: LeadStatus) => void;
}

export function LeadTable({ leads, canDelete, busyId, onEdit, onDelete, onStatusChange }: Props) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3 font-medium">Lead</th>
            <th className="px-4 py-3 font-medium">Property</th>
            <th className="px-4 py-3 font-medium">Budget</th>
            <th className="px-4 py-3 font-medium">Location</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Source</th>
            <th className="px-4 py-3 font-medium text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {leads.map((lead) => (
            <tr key={lead.id} className="hover:bg-slate-50/60">
              <td className="px-4 py-3">
                <Link href={`/leads/${lead.id}`} className="font-medium text-indigo-700 hover:underline">
                  {lead.name}
                </Link>
                <p className="text-xs text-slate-500">{lead.email}</p>
                <p className="text-xs text-slate-500">{lead.phone}</p>
              </td>
              <td className="px-4 py-3">{lead.propertyType}</td>
              <td className="px-4 py-3 font-medium">{formatCurrency(lead.budget)}</td>
              <td className="px-4 py-3 text-slate-600">{lead.location}</td>
              <td className="px-4 py-3">
                {busyId === lead.id ? (
                  <StatusBadge status={lead.status} />
                ) : (
                  <select
                    aria-label={`Status for ${lead.name}`}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs outline-none focus:border-indigo-500"
                    value={lead.status}
                    onChange={(event) => onStatusChange(lead, event.target.value as LeadStatus)}
                  >
                    {LEAD_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                )}
              </td>
              <td className="px-4 py-3 text-slate-600">{lead.source}</td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(lead)}
                    className="rounded-md px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50"
                  >
                    Edit
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(lead)}
                      className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
