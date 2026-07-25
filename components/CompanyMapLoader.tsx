"use client";

import dynamic from "next/dynamic";
import type { Company } from "@/types/company";

interface CompanyMapLoaderProps {
  companies: Company[];
  selected: Company | null;
  onSelect: (company: Company | null) => void;
  bottomInset?: number;
}

const CompanyMap = dynamic(
  () => import("./CompanyMap").then((m) => m.CompanyMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-[#e8eef3] text-sm text-slate-500">
        Carregando mapa…
      </div>
    ),
  },
);

export function CompanyMapLoader(props: CompanyMapLoaderProps) {
  return <CompanyMap {...props} />;
}
