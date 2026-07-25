"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { mockCompanies } from "@/data/mockCompanies";
import {
  COMPANIES_REFRESH_MS,
  fetchCompanies,
} from "@/lib/companies";
import {
  loadDiscoveredCompanies,
  saveDiscoveredCompanies,
} from "@/lib/discoveredCompanies";
import type { Company } from "@/types/company";

export function useCompanies() {
  const [seedCompanies, setSeedCompanies] = useState<Company[]>(mockCompanies);
  const [discovered, setDiscovered] = useState<Company[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    setDiscovered(loadDiscoveredCompanies());
  }, []);

  const companies = useMemo(() => {
    const seedIds = new Set(seedCompanies.map((c) => c.id));
    const extras = discovered.filter((c) => !seedIds.has(c.id));
    return [...seedCompanies, ...extras];
  }, [seedCompanies, discovered]);

  const refresh = useCallback(async () => {
    if (!mounted.current) return;
    setRefreshing(true);
    setError(null);
    try {
      const next = await fetchCompanies();
      if (!mounted.current) return;
      setSeedCompanies(next);
      setLastUpdated(new Date());
    } catch {
      if (!mounted.current) return;
      setError("Falha ao atualizar");
    } finally {
      if (mounted.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    const id = window.setInterval(() => {
      void refresh();
    }, COMPANIES_REFRESH_MS);
    return () => {
      mounted.current = false;
      window.clearInterval(id);
    };
  }, [refresh]);

  const addDiscovered = useCallback((company: Company) => {
    setDiscovered((prev) => {
      if (prev.some((c) => c.id === company.id)) return prev;
      const next = [
        ...prev,
        { ...company, addressUncertain: true, source: "live" as const },
      ];
      saveDiscoveredCompanies(next);
      return next;
    });
  }, []);

  return {
    companies,
    lastUpdated,
    refreshing,
    error,
    refresh,
    addDiscovered,
  };
}
