"use client";

import { useEffect, useRef, useState } from "react";
import type { Company } from "@/types/company";
import { searchCompaniesLive } from "@/lib/liveSearch";
import { normalizeSearch } from "@/lib/search";

const DEBOUNCE_MS = 700;

interface UseLiveCompanySearchOptions {
  query: string;
  /** Resultados locais já filtrados — só busca ao vivo se poucos */
  localCount: number;
  knownCompanies: Company[];
  enabled?: boolean;
}

export function useLiveCompanySearch({
  query,
  localCount,
  knownCompanies,
  enabled = true,
}: UseLiveCompanySearchOptions) {
  const [candidates, setCandidates] = useState<Company[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const knownRef = useRef(knownCompanies);
  knownRef.current = knownCompanies;

  useEffect(() => {
    const q = query.trim();
    abortRef.current?.abort();

    if (!enabled || q.length < 3) {
      setCandidates([]);
      setLoading(false);
      setError(null);
      setSearched(false);
      return;
    }

    if (localCount >= 3) {
      setCandidates([]);
      setLoading(false);
      setError(null);
      setSearched(false);
      return;
    }

    setLoading(true);
    setError(null);
    setCandidates([]);

    const timer = window.setTimeout(async () => {
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const found = await searchCompaniesLive(q, ctrl.signal);
        if (ctrl.signal.aborted) return;

        const existingIds = new Set(knownRef.current.map((c) => c.id));
        const existingNames = new Set(
          knownRef.current.map((c) => normalizeSearch(c.name)),
        );
        const filtered = found.filter((c) => {
          if (existingIds.has(c.id)) return false;
          if (existingNames.has(normalizeSearch(c.name))) return false;
          return true;
        });

        setCandidates(filtered.slice(0, 5));
        setSearched(true);
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
        setCandidates([]);
        setError("Não foi possível buscar fora da lista agora.");
        setSearched(true);
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query, localCount, enabled]);

  return { candidates, loading, error, searched };
}
