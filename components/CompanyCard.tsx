"use client";

import { useState } from "react";
import type { Company } from "@/types/company";
import { getLocationPreviewUrl } from "@/lib/staticMap";

interface CompanyCardProps {
  company: Company;
  onClose?: () => void;
  compact?: boolean;
}

export function CompanyCard({ company, onClose, compact }: CompanyCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const previewUrl = getLocationPreviewUrl(company.lat, company.lng);
  const facadeUrl = company.imageUrl;
  const showFacade = Boolean(facadeUrl) && !imgFailed;
  const uncertain = Boolean(company.addressUncertain);

  return (
    <article
      className={`overflow-hidden rounded-2xl bg-white shadow-[0_12px_40px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/80 ${
        compact ? "w-full" : "w-[300px] sm:w-[320px]"
      }`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={showFacade ? facadeUrl : previewUrl}
          alt={`Fachada / localização — ${company.name}`}
          className="h-full w-full object-cover"
          onError={() => setImgFailed(true)}
        />
        <div className="absolute bottom-2 left-2 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
          {showFacade ? "Fachada" : "Mapa do endereço"}
        </div>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-slate-700 shadow-sm transition hover:bg-white"
          >
            ×
          </button>
        ) : null}
      </div>

      <div className="space-y-2.5 px-4 py-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900">
            {company.name}
          </h3>
          <span className="shrink-0 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent)]">
            {company.sector}
          </span>
        </div>

        <p className="text-xs font-medium text-slate-500">
          {company.neighborhood}
        </p>

        {uncertain ? (
          <div className="rounded-xl bg-amber-50 px-3 py-2.5 ring-1 ring-amber-200/80">
            <p className="text-[11px] font-semibold text-amber-800">
              Endereço não confirmado
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-amber-700/90">
              Achado em tempo real (OpenStreetMap). Pode não ser a sede correta
              — valide antes de usar.
            </p>
          </div>
        ) : null}

        <div className="rounded-xl bg-slate-50 px-3 py-2.5 ring-1 ring-slate-100">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Endereço{uncertain ? " (estimado)" : ""}
          </p>
          <p className="mt-0.5 text-[13px] font-medium leading-snug text-slate-800">
            {company.address}
          </p>
          <p className="mt-1 text-[12px] font-semibold tabular-nums text-slate-600">
            CEP {company.cep}
            {uncertain && company.cep === "00000-000" ? " · desconhecido" : ""}
          </p>
        </div>

        <p className="text-[13px] leading-relaxed text-slate-600">
          {company.description}
        </p>

        {company.website ? (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex text-[12px] font-semibold text-[var(--accent)] transition hover:text-[var(--accent-hover)]"
            onClick={(e) => e.stopPropagation()}
          >
            Visitar site →
          </a>
        ) : null}
      </div>
    </article>
  );
}
