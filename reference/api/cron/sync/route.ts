import { NextRequest, NextResponse } from "next/server";

/**
 * Referência do cron (não incluso no export estático HostGator).
 * Em hosting Node (Vercel etc.), mover de volta para app/api/cron/sync/route.ts.
 *
 * Cron semanal de sincronização de empresas / endereços / fotos.
 *
 * Como acionar (exemplos):
 * - Vercel Cron (`vercel.json`): GET/POST /api/cron/sync toda segunda 06:00 UTC
 * - GitHub Actions schedule + curl com Authorization Bearer
 * - Worker externo (Cloud Scheduler, cron-job.org) batendo neste endpoint
 *
 * Proteção: envie `Authorization: Bearer ${CRON_SECRET}`.
 *
 * Fluxo pretendido (estrutura lógica — hoje simulado com mock):
 * 1. Buscar fontes externas (API de dados de mercado, CRM, scraper de imóveis comerciais)
 * 2. Diff contra o dataset atual (novas empresas, mudanças de endereço, fotos desatualizadas)
 * 3. Validar geocoding dos endereços e atualizar lat/lng quando necessário
 * 4. Persistir alterações (DB) e invalidar cache / regenerar tiles se aplicável
 * 5. Registrar métricas e alertas para falhas de validação
 */
export async function GET(request: NextRequest) {
  return runSync(request);
}

export async function POST(request: NextRequest) {
  return runSync(request);
}

async function runSync(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = new Date().toISOString();

  const ingestedCandidates = [
    {
      name: "Nova empresa candidata",
      address: "Av. Brigadeiro Faria Lima, 1000 — São Paulo, SP",
      source: "market-api-mock",
    },
  ];

  const diffSummary = {
    created: 0,
    updated: 0,
    photosRefreshed: 0,
    addressesValidated: 0,
    skipped: ingestedCandidates.length,
  };

  return NextResponse.json({
    ok: true,
    job: "weekly-company-sync",
    startedAt,
    finishedAt: new Date().toISOString(),
    message:
      "Sync simulado com sucesso. Substitua os stubs por integração real de mercado/scraper.",
    diffSummary,
    nextSteps: [
      "Conectar API de dados de mercado ou pipeline de scraper",
      "Persistir empresas em banco (Postgres/Supabase)",
      "Agendar via Vercel Cron ou scheduler externo",
    ],
  });
}
