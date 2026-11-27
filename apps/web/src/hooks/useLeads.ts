"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, toQueryString } from "@/lib/api";
import type { Lead, LeadInput, LeadQuery, LeadStatus, Paginated } from "@/lib/types";

const emptyMeta: Paginated<Lead>["meta"] = { total: 0, page: 1, limit: 10, totalPages: 0 };

export function useLeads(query: LeadQuery) {
  const { search, status, propertyType, location, budgetMin, budgetMax, page, limit } = query;
  const [data, setData] = useState<Lead[]>([]);
  const [meta, setMeta] = useState<Paginated<Lead>["meta"]>(emptyMeta);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const queryString = toQueryString({
        search,
        status,
        propertyType,
        location,
        budgetMin,
        budgetMax,
        page,
        limit,
      });
      const result = await apiFetch<Paginated<Lead>>(`/leads${queryString}`);
      setData(result.data);
      setMeta(result.meta);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load leads.");
    } finally {
      setLoading(false);
    }
  }, [search, status, propertyType, location, budgetMin, budgetMax, page, limit]);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(
    async (input: LeadInput) => {
      const created = await apiFetch<Lead>("/leads", {
        method: "POST",
        body: JSON.stringify(input),
      });
      await load();
      return created;
    },
    [load],
  );

  const update = useCallback(
    async (id: string, input: Partial<LeadInput>) => {
      const updated = await apiFetch<Lead>(`/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify(input),
      });
      await load();
      return updated;
    },
    [load],
  );

  const setStatus = useCallback(
    async (id: string, nextStatus: LeadStatus) => {
      await apiFetch<Lead>(`/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      await load();
    },
    [load],
  );

  const bulkStatus = useCallback(
    async (leadIds: string[], nextStatus: LeadStatus) => {
      const result = await apiFetch<{ updated: number }>("/leads/bulk-status", {
        method: "PATCH",
        body: JSON.stringify({ leadIds, status: nextStatus }),
      });
      await load();
      return result;
    },
    [load],
  );

  const remove = useCallback(
    async (id: string) => {
      await apiFetch<null>(`/leads/${id}`, { method: "DELETE" });
      await load();
    },
    [load],
  );

  return { data, meta, loading, error, reload: load, create, update, setStatus, bulkStatus, remove };
}
