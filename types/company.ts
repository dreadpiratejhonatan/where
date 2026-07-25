export type CompanySector =
  | "Tecnologia"
  | "Financeiro"
  | "Educação"
  | "Saúde"
  | "Coworking";

export interface Company {
  id: string;
  name: string;
  sector: CompanySector;
  neighborhood: string;
  address: string;
  /** CEP no formato 00000-000 */
  cep: string;
  description: string;
  lat: number;
  lng: number;
  imageUrl: string;
  website?: string;
  /**
   * true = endereço veio de busca ao vivo / OSM e pode estar impreciso.
   * Sempre exibir aviso no card e na lista.
   */
  addressUncertain?: boolean;
  /** seed = lista curada; live = descoberta em tempo real */
  source?: "seed" | "live";
}

export const COMPANY_SECTORS: CompanySector[] = [
  "Tecnologia",
  "Financeiro",
  "Educação",
  "Saúde",
  "Coworking",
];
