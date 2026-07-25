import type { Company, CompanySector } from "@/types/company";
import { normalizeSearch } from "@/lib/search";

/** Pinheiros / Jardins → Brooklin / Itaim → Vila Olímpia */
const VIEWBOX = "-46.740,-23.540,-46.635,-23.645";
const BBOX = {
  south: -23.645,
  west: -46.74,
  north: -23.54,
  east: -46.635,
};

/** Grande SP — corte duro de lixo geográfico */
const SP_BOUNDS = {
  south: -23.78,
  west: -46.9,
  north: -23.4,
  east: -46.35,
};

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  class?: string;
  type?: string;
  category?: string;
  name?: string;
  display_name: string;
  importance?: number;
  address?: {
    amenity?: string;
    office?: string;
    shop?: string;
    building?: string;
    road?: string;
    house_number?: string;
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    city?: string;
    postcode?: string;
  };
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

const REJECT_CLASSES = new Set([
  "highway",
  "railway",
  "waterway",
  "natural",
  "landuse",
  "place",
  "boundary",
  "aeroway",
  "leisure",
]);

const PREFER_CLASSES = new Set([
  "office",
  "amenity",
  "building",
  "shop",
  "craft",
  "tourism",
  "company",
]);

function isInSp(lat: number, lng: number): boolean {
  return (
    lat >= SP_BOUNDS.south &&
    lat <= SP_BOUNDS.north &&
    lng >= SP_BOUNDS.west &&
    lng <= SP_BOUNDS.east
  );
}

function looksLikeStreetName(name: string): boolean {
  return /^(rua|r\.|avenida|av\.|alameda|al\.|travessa|praça|praca|estrada|rodovia)\b/i.test(
    name.trim(),
  );
}

function isUsefulNominatim(r: NominatimResult): boolean {
  const cls = r.class || r.category || "";
  const typ = r.type || "";
  if (REJECT_CLASSES.has(cls)) return false;
  if (cls === "place" || typ === "city" || typ === "state" || typ === "suburb") {
    return false;
  }
  if (
    typ === "bus_stop" ||
    typ === "platform" ||
    (typ === "yes" && cls === "highway")
  ) {
    return false;
  }
  const name = r.name || "";
  if (looksLikeStreetName(name) && !PREFER_CLASSES.has(cls)) return false;
  return true;
}

function guessSector(blob: string): CompanySector {
  const b = blob.toLowerCase();
  if (/hospital|clinic|saúde|saude|health|dentist|farmac/.test(b)) return "Saúde";
  if (/school|university|college|educ|campus|faculdade/.test(b)) return "Educação";
  if (/cowork|co-work|wework|regus|spaces/.test(b)) return "Coworking";
  if (
    /bank|finance|insurance|seguro|invest|capital|advogad|lawyer|lawyer|consult|office=lawyer/.test(
      b,
    )
  ) {
    return "Financeiro";
  }
  return "Tecnologia";
}

function formatCep(postcode?: string): string {
  if (!postcode) return "00000-000";
  const digits = postcode.replace(/\D/g, "");
  if (digits.length === 8) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return postcode;
}

function companyFromParts(input: {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  neighborhood: string;
  cep: string;
  sectorHint: string;
}): Company {
  return {
    id: input.id,
    name: input.name,
    sector: guessSector(`${input.sectorHint} ${input.name}`),
    neighborhood: input.neighborhood || "São Paulo",
    address: input.address,
    cep: input.cep,
    description:
      "Encontrada em tempo real (OpenStreetMap). O endereço pode estar impreciso — confirme antes de usar.",
    lat: input.lat,
    lng: input.lng,
    imageUrl:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=900&q=80",
    addressUncertain: true,
    source: "live",
  };
}

export function nominatimToCompany(
  result: NominatimResult,
  query: string,
): Company {
  const name =
    result.name?.trim() ||
    result.address?.office ||
    result.address?.amenity ||
    query.trim();

  const road = result.address?.road;
  const number = result.address?.house_number;
  const address = road
    ? `${road}${number ? `, ${number}` : ""} — São Paulo, SP`
    : `${result.display_name.split(",").slice(0, 3).join(", ")} — São Paulo, SP`;

  return companyFromParts({
    id: `live-osm-${result.place_id}`,
    name,
    lat: Number(result.lat),
    lng: Number(result.lon),
    address,
    neighborhood:
      result.address?.suburb ||
      result.address?.neighbourhood ||
      result.address?.city_district ||
      "São Paulo",
    cep: formatCep(result.address?.postcode),
    sectorHint: `${result.class ?? ""} ${result.type ?? ""}`,
  });
}

function overpassToCompany(el: OverpassElement, query: string): Company | null {
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat == null || lng == null || !isInSp(lat, lng)) return null;

  const tags = el.tags ?? {};
  const name = tags.name || tags.brand || tags.operator || query.trim();
  if (!name || looksLikeStreetName(name)) return null;

  const road = tags["addr:street"];
  const number = tags["addr:housenumber"];
  const address = road
    ? `${road}${number ? `, ${number}` : ""} — São Paulo, SP`
    : `${name} — São Paulo, SP (localização aproximada)`;

  return companyFromParts({
    id: `live-overpass-${el.type}-${el.id}`,
    name,
    lat,
    lng,
    address,
    neighborhood: tags["addr:suburb"] || tags["addr:district"] || "São Paulo",
    cep: formatCep(tags["addr:postcode"]),
    sectorHint: `${tags.office ?? ""} ${tags.amenity ?? ""} ${tags.shop ?? ""}`,
  });
}

async function nominatimQuery(
  q: string,
  signal?: AbortSignal,
): Promise<NominatimResult[]> {
  const params = new URLSearchParams({
    q,
    format: "jsonv2",
    addressdetails: "1",
    limit: "10",
    countrycodes: "br",
    viewbox: VIEWBOX,
    bounded: "0",
    "accept-language": "pt-BR",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    { signal, headers: { Accept: "application/json" } },
  );
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  return (await res.json()) as NominatimResult[];
}

async function searchNominatim(
  query: string,
  signal?: AbortSignal,
): Promise<Company[]> {
  const first = await nominatimQuery(`${query} São Paulo`, signal);
  let useful = first.filter(isUsefulNominatim);

  // Uma segunda tentativa só se a primeira veio só com ruas/lixo
  if (useful.length === 0 && !signal?.aborted) {
    await new Promise((r) => setTimeout(r, 1100));
    if (!signal?.aborted) {
      const second = await nominatimQuery(
        `${query} escritório OR office São Paulo`,
        signal,
      );
      useful = second.filter(isUsefulNominatim);
    }
  }

  return useful
    .filter((r) => isInSp(Number(r.lat), Number(r.lon)))
    .map((r) => nominatimToCompany(r, query));
}

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

async function searchOverpass(
  query: string,
  signal?: AbortSignal,
): Promise<Company[]> {
  const escaped = query.replace(/["\\]/g, "");
  if (escaped.length < 3) return [];

  const { south, west, north, east } = BBOX;
  const body = `
[out:json][timeout:12];
(
  nwr["name"~"${escaped}",i]["office"](${south},${west},${north},${east});
  nwr["name"~"${escaped}",i]["amenity"](${south},${west},${north},${east});
  nwr["brand"~"${escaped}",i](${south},${west},${north},${east});
);
out center 10;
`.trim();

  let lastError: Error | null = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    if (signal?.aborted) break;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Accept: "application/json",
        },
        body: `data=${encodeURIComponent(body)}`,
      });
      if (!res.ok) {
        lastError = new Error(`Overpass ${res.status}`);
        continue;
      }
      const data = (await res.json()) as { elements?: OverpassElement[] };
      const companies: Company[] = [];
      for (const el of data.elements ?? []) {
        const c = overpassToCompany(el, query);
        if (c) companies.push(c);
      }
      return companies;
    } catch (e) {
      lastError = e as Error;
    }
  }

  if (lastError) throw lastError;
  return [];
}

const STOP_WORDS = new Set([
  "sao",
  "paulo",
  "sp",
  "brasil",
  "brazil",
  "avenida",
  "rua",
  "faria",
  "lima",
  "itaim",
  "vila",
  "olimpia",
  "escritorio",
  "office",
  "sede",
]);

function queryTokens(query: string): string[] {
  return normalizeSearch(query)
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

function nameMatchesQuery(name: string, query: string): boolean {
  const n = normalizeSearch(name);
  const q = normalizeSearch(query);
  if (n.includes(q) || q.includes(n)) return true;
  const tokens = queryTokens(query);
  if (tokens.length === 0) return n.length > 0;
  // Basta o "núcleo" da busca (ex.: Starbucks) bater no nome
  return tokens.some((t) => n.includes(t));
}

function rankAndDedup(companies: Company[], query: string): Company[] {
  const qNorm = normalizeSearch(query);
  const tokens = queryTokens(query);
  const seen = new Set<string>();

  return companies
    .filter((c) => nameMatchesQuery(c.name, query))
    .sort((a, b) => {
      const aName = normalizeSearch(a.name);
      const bName = normalizeSearch(b.name);
      const aExact = aName === qNorm ? 0 : tokens.some((t) => aName === t) ? 1 : 2;
      const bExact = bName === qNorm ? 0 : tokens.some((t) => bName === t) ? 1 : 2;
      if (aExact !== bExact) return aExact - bExact;
      const aAddr = a.address.includes("localização aproximada") ? 1 : 0;
      const bAddr = b.address.includes("localização aproximada") ? 1 : 0;
      return aAddr - bAddr;
    })
    .filter((c) => {
      const key = `${normalizeSearch(c.name)}:${c.lat.toFixed(4)}:${c.lng.toFixed(4)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 5);
}

/**
 * Busca empresas reais na região via OpenStreetMap (Nominatim + Overpass).
 * Sempre marca addressUncertain — o ponto pode não ser a sede oficial.
 */
export async function searchCompaniesLive(
  query: string,
  signal?: AbortSignal,
): Promise<Company[]> {
  const q = query.trim();
  if (q.length < 3) return [];

  const results: Company[] = [];

  // Overpass primeiro (melhor para office/amenity); Nominatim como complemento
  const settled = await Promise.allSettled([
    searchOverpass(q, signal),
    searchNominatim(q, signal),
  ]);

  for (const r of settled) {
    if (r.status === "fulfilled") results.push(...r.value);
  }

  // Se ambos falharam de verdade
  if (
    settled.every((r) => r.status === "rejected") &&
    results.length === 0
  ) {
    throw new Error("Busca ao vivo falhou");
  }

  return rankAndDedup(results, q);
}
