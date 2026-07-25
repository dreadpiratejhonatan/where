"use client";

import type { Company, CompanySector } from "@/types/company";
import { COMPANY_SECTORS } from "@/types/company";

interface SearchSidebarProps {
  companies: Company[];
  query: string;
  selectedSector: CompanySector | "Todos";
  selectedId: string | null;
  onQueryChange: (value: string) => void;
  onSectorChange: (sector: CompanySector | "Todos") => void;
  onSelect: (company: Company) => void;
  /** Candidatos OSM ainda não adicionados */
  liveCandidates?: Company[];
  liveLoading?: boolean;
  liveError?: string | null;
  liveSearched?: boolean;
  onAddLive?: (company: Company) => void;
  className?: string;
}

export function SearchSidebar({
  companies,
  query,
  selectedSector,
  selectedId,
  onQueryChange,
  onSectorChange,
  onSelect,
  liveCandidates = [],
  liveLoading = false,
  liveError = null,
  liveSearched = false,
  onAddLive,
  className = "",
}: SearchSidebarProps) {
  const showLive =
    query.trim().length >= 3 &&
    (liveLoading || liveSearched || liveCandidates.length > 0 || Boolean(liveError));

  return (
    <aside
      className={`flex h-full min-h-0 flex-col border-r border-slate-200/80 bg-white ${className}`}
    >
      <div className="space-y-3 border-b border-slate-100 px-4 py-4">
        <label className="block">
          <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Buscar
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Empresa, bairro ou setor..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[var(--accent)] focus:bg-white focus:ring-2 focus:ring-[var(--accent-soft)]"
          />
        </label>

        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Setor
          </p>
          <div className="flex flex-wrap gap-1.5">
            <FilterChip
              active={selectedSector === "Todos"}
              onClick={() => onSectorChange("Todos")}
            >
              Todos
            </FilterChip>
            {COMPANY_SECTORS.map((sector) => (
              <FilterChip
                key={sector}
                active={selectedSector === sector}
                onClick={() => onSectorChange(sector)}
              >
                {sector}
              </FilterChip>
            ))}
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        <p className="px-2 pb-2 text-[11px] font-medium text-slate-400">
          {companies.length}{" "}
          {companies.length === 1 ? "empresa" : "empresas"}
        </p>
        <ul className="space-y-1">
          {companies.map((company) => {
            const active = company.id === selectedId;
            return (
              <li key={company.id}>
                <button
                  type="button"
                  onClick={() => onSelect(company)}
                  className={`w-full rounded-xl px-3 py-3 text-left transition ${
                    active
                      ? "bg-[var(--accent-soft)] ring-1 ring-[var(--accent)]/20"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {company.name}
                      {company.addressUncertain ? (
                        <span className="ml-1.5 align-middle text-[10px] font-semibold text-amber-600">
                          ?
                        </span>
                      ) : null}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400">
                      {company.sector}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {company.neighborhood}
                    {company.addressUncertain ? (
                      <span className="text-amber-600"> · endereço incerto</span>
                    ) : null}
                  </p>
                </button>
              </li>
            );
          })}
          {companies.length === 0 && !showLive ? (
            <li className="px-3 py-8 text-center text-sm text-slate-400">
              Nenhuma empresa na lista. Digite o nome para buscar ao vivo.
            </li>
          ) : null}
        </ul>

        {showLive ? (
          <div className="mt-3 border-t border-slate-100 px-2 pt-3">
            <p className="px-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-700/80">
              Fora da lista · OpenStreetMap
            </p>
            {liveLoading ? (
              <p className="px-1 py-3 text-xs text-slate-500">
                Procurando empresas reais na região…
              </p>
            ) : null}
            {liveError ? (
              <p className="px-1 py-2 text-xs text-rose-600">{liveError}</p>
            ) : null}
            {!liveLoading && liveSearched && liveCandidates.length === 0 && !liveError ? (
              <p className="px-1 py-3 text-xs text-slate-500">
                Nenhum resultado confiável encontrado no mapa aberto.
              </p>
            ) : null}
            <ul className="space-y-1.5">
              {liveCandidates.map((company) => (
                <li
                  key={company.id}
                  className="rounded-xl bg-amber-50/80 px-3 py-3 ring-1 ring-amber-100"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {company.name}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        {company.address}
                      </p>
                      <p className="mt-1 text-[10px] font-medium text-amber-700">
                        Endereço não confirmado
                      </p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onSelect(company)}
                      className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
                    >
                      Ver no mapa
                    </button>
                    {onAddLive ? (
                      <button
                        type="button"
                        onClick={() => onAddLive(company)}
                        className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-amber-700"
                      >
                        Adicionar à lista
                      </button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
        active
          ? "bg-[var(--accent)] text-white shadow-sm"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
      }`}
    >
      {children}
    </button>
  );
}
