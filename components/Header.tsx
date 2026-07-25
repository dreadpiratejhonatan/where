"use client";

interface HeaderProps {
  companyCount?: number;
  lastUpdated?: Date | null;
  refreshing?: boolean;
  onRefresh?: () => void;
}

function formatUpdatedAt(date: Date | null | undefined): string {
  if (!date) return "—";
  return date.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Header({
  companyCount,
  lastUpdated,
  refreshing = false,
  onRefresh,
}: HeaderProps) {
  return (
    <header className="z-40 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur md:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent)] text-sm font-semibold text-white shadow-sm">
          W
        </div>
        <div className="leading-tight">
          <p className="text-[15px] font-semibold tracking-tight text-slate-900">
            Where
          </p>
          <p className="hidden text-[11px] text-slate-500 sm:block">
            Mapa corporativo · São Paulo
            {typeof companyCount === "number" ? ` · ${companyCount}` : ""}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500">
        <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 sm:inline">
          Itaim · Faria Lima · Vila Olímpia
        </span>
        <span
          className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600 md:inline-flex"
          title="Atualização automática a cada 2 minutos"
          suppressHydrationWarning
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              refreshing ? "animate-pulse bg-emerald-500" : "bg-slate-400"
            }`}
          />
          <span suppressHydrationWarning>
            {refreshing
              ? "Atualizando…"
              : `Atualizado ${formatUpdatedAt(lastUpdated)}`}
          </span>
        </span>
        {onRefresh ? (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            {refreshing ? "…" : "Atualizar"}
          </button>
        ) : null}
      </div>
    </header>
  );
}
