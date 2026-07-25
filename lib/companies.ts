import { mockCompanies } from "@/data/mockCompanies";
import type { Company } from "@/types/company";

/** Intervalo de refresh automático no cliente (2 minutos). */
export const COMPANIES_REFRESH_MS = 2 * 60 * 1000;

const COMPANIES_JSON_PATH = `${process.env.NEXT_PUBLIC_BASE_PATH ?? "/where"}/companies.json`;

function isCompanyArray(value: unknown): value is Company[] {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    typeof value[0] === "object" &&
    value[0] !== null &&
    "id" in value[0] &&
    "name" in value[0] &&
    "lat" in value[0] &&
    "lng" in value[0]
  );
}

/** Busca companies.json (atualizável no HostGator) com fallback para o mock embutido. */
export async function fetchCompanies(): Promise<Company[]> {
  try {
    const url = `${COMPANIES_JSON_PATH}?t=${Date.now()}`;
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) return [...mockCompanies];
    const data: unknown = await res.json();
    if (!isCompanyArray(data)) return [...mockCompanies];
    return data;
  } catch {
    return [...mockCompanies];
  }
}
