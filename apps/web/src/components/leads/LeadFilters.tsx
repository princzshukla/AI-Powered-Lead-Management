"use client";

import { useEffect, useState } from "react";
import { LEAD_STATUSES, PROPERTY_TYPES } from "@/lib/constants";
import type { LeadQuery } from "@/lib/types";

interface Props {
  filters: LeadQuery;
  onChange: (patch: Partial<LeadQuery>) => void;
  onReset: () => void;
}

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500";

export function LeadFilters({ filters, onChange, onReset }: Props) {
  const [search, setSearch] = useState(filters.search ?? "");

  useEffect(() => {
    setSearch(filters.search ?? "");
  }, [filters.search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = search.trim() || undefined;
      if (value !== filters.search) onChange({ search: value, page: 1 });
    }, 300);
    return () => clearTimeout(timer);
    // onChange is stable via useCallback in the parent.
  }, [search, filters.search, onChange]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
        <div className="xl:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="search">
            Search
          </label>
          <input
            id="search"
            className={inputClass}
            placeholder="Name, email, phone or location"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="status">
            Status
          </label>
          <select
            id="status"
            className={inputClass}
            value={filters.status ?? ""}
            onChange={(event) =>
              onChange({ status: (event.target.value || undefined) as LeadQuery["status"], page: 1 })
            }
          >
            <option value="">All statuses</option>
            {LEAD_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status.replace("_", " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="propertyType">
            Property
          </label>
          <select
            id="propertyType"
            className={inputClass}
            value={filters.propertyType ?? ""}
            onChange={(event) => onChange({ propertyType: event.target.value || undefined, page: 1 })}
          >
            <option value="">All types</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="budgetMin">
            Min budget (₹)
          </label>
          <input
            id="budgetMin"
            type="number"
            min={0}
            className={inputClass}
            placeholder="0"
            value={filters.budgetMin ?? ""}
            onChange={(event) =>
              onChange({
                budgetMin: event.target.value ? Number(event.target.value) : undefined,
                page: 1,
              })
            }
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600" htmlFor="budgetMax">
            Max budget (₹)
          </label>
          <input
            id="budgetMax"
            type="number"
            min={0}
            className={inputClass}
            placeholder="Any"
            value={filters.budgetMax ?? ""}
            onChange={(event) =>
              onChange({
                budgetMax: event.target.value ? Number(event.target.value) : undefined,
                page: 1,
              })
            }
          />
        </div>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onReset}
          className="text-sm font-medium text-slate-500 hover:text-indigo-600"
        >
          Clear filters
        </button>
      </div>
    </div>
  );
}
