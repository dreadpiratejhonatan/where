import type { Company } from "@/types/company";

const STORAGE_KEY = "where:discovered-companies";

export function loadDiscoveredCompanies(): Company[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const data: unknown = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    return data.filter(
      (c): c is Company =>
        typeof c === "object" &&
        c !== null &&
        typeof (c as Company).id === "string" &&
        typeof (c as Company).name === "string" &&
        typeof (c as Company).lat === "number" &&
        typeof (c as Company).lng === "number",
    );
  } catch {
    return [];
  }
}

export function saveDiscoveredCompanies(companies: Company[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(companies));
  } catch {
    // quota / private mode — ignora
  }
}
