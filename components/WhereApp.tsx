"use client";

import { useEffect, useMemo, useState } from "react";
import type { Company, CompanySector } from "@/types/company";
import { matchesQuery } from "@/lib/search";
import { useCompanies } from "@/hooks/useCompanies";
import { useLiveCompanySearch } from "@/hooks/useLiveCompanySearch";
import { Header } from "./Header";
import { SearchSidebar } from "./SearchSidebar";
import { CompanyMapLoader } from "./CompanyMapLoader";
import { BottomSheet } from "./BottomSheet";

export function WhereApp() {
  const { companies, lastUpdated, refreshing, refresh, addDiscovered } =
    useCompanies();
  const [query, setQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState<
    CompanySector | "Todos"
  >("Todos");
  const [selected, setSelected] = useState<Company | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  /** Candidatos OSM “vistos” no mapa sem ainda adicionar à lista */
  const [previewLive, setPreviewLive] = useState<Company[]>([]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!selected) return;
    const next = companies.find((c) => c.id === selected.id);
    if (next) setSelected(next);
  }, [companies, selected?.id]);

  const filtered = useMemo(() => {
    return companies.filter((company) => {
      const sectorOk =
        selectedSector === "Todos" || company.sector === selectedSector;
      if (!sectorOk) return false;
      return matchesQuery(
        query,
        company.name,
        company.neighborhood,
        company.sector,
        company.address,
        company.cep,
        company.description,
      );
    });
  }, [companies, query, selectedSector]);

  const { candidates, loading, error, searched } = useLiveCompanySearch({
    query,
    localCount: filtered.length,
    knownCompanies: companies,
  });

  const mapCompanies = useMemo(() => {
    const ids = new Set(filtered.map((c) => c.id));
    const extras = previewLive.filter((c) => !ids.has(c.id));
    return [...filtered, ...extras];
  }, [filtered, previewLive]);

  const selectedVisible = useMemo(() => {
    if (!selected) return null;
    if (mapCompanies.some((c) => c.id === selected.id)) return selected;
    return null;
  }, [selected, mapCompanies]);

  function handleSelect(company: Company) {
    setSelected(company);
    if (company.source === "live" || company.addressUncertain) {
      setPreviewLive((prev) =>
        prev.some((c) => c.id === company.id) ? prev : [...prev, company],
      );
    }
  }

  function handleAddLive(company: Company) {
    addDiscovered(company);
    setSelected(company);
    setPreviewLive((prev) => prev.filter((c) => c.id !== company.id));
  }

  const liveCandidates = useMemo(() => {
    const knownIds = new Set(companies.map((c) => c.id));
    return candidates.filter((c) => !knownIds.has(c.id));
  }, [candidates, companies]);

  const listProps = {
    companies: filtered,
    query,
    selectedSector,
    selectedId: selectedVisible?.id ?? null,
    onQueryChange: setQuery,
    onSectorChange: setSelectedSector,
    onSelect: handleSelect,
    liveCandidates,
    liveLoading: loading,
    liveError: error,
    liveSearched: searched,
    onAddLive: handleAddLive,
  };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50">
      <Header
        companyCount={companies.length}
        lastUpdated={lastUpdated}
        refreshing={refreshing}
        onRefresh={() => void refresh()}
      />
      <div className="relative flex min-h-0 flex-1">
        <SearchSidebar
          {...listProps}
          className="hidden w-[340px] shrink-0 md:flex"
        />
        <main className="relative min-w-0 flex-1 pb-[28vh] md:pb-0">
          <CompanyMapLoader
            companies={mapCompanies}
            selected={selectedVisible}
            onSelect={setSelected}
            bottomInset={isMobile ? 180 : 0}
          />
        </main>
        <BottomSheet {...listProps} />
      </div>
    </div>
  );
}
