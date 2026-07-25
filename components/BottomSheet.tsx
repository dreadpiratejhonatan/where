"use client";

import { useMemo, useRef, useState } from "react";
import type { Company, CompanySector } from "@/types/company";
import { SearchSidebar } from "./SearchSidebar";

type SheetHeight = "peek" | "half" | "full";

interface BottomSheetProps {
  companies: Company[];
  query: string;
  selectedSector: CompanySector | "Todos";
  selectedId: string | null;
  onQueryChange: (value: string) => void;
  onSectorChange: (sector: CompanySector | "Todos") => void;
  onSelect: (company: Company) => void;
  liveCandidates?: Company[];
  liveLoading?: boolean;
  liveError?: string | null;
  liveSearched?: boolean;
  onAddLive?: (company: Company) => void;
}

const HEIGHTS: Record<SheetHeight, string> = {
  peek: "28vh",
  half: "52vh",
  full: "85vh",
};

export function BottomSheet(props: BottomSheetProps) {
  const [height, setHeight] = useState<SheetHeight>("peek");
  const startY = useRef<number | null>(null);
  const startHeight = useRef<SheetHeight>("peek");

  const order = useMemo(() => ["peek", "half", "full"] as SheetHeight[], []);

  function snapFromDelta(deltaY: number) {
    const idx = order.indexOf(startHeight.current);
    if (deltaY < -40) {
      setHeight(order[Math.min(idx + 1, order.length - 1)]);
    } else if (deltaY > 40) {
      setHeight(order[Math.max(idx - 1, 0)]);
    }
  }

  return (
    <div
      className="pointer-events-none absolute inset-x-0 bottom-0 z-30 md:hidden"
      style={{ height: HEIGHTS[height] }}
    >
      <div className="pointer-events-auto flex h-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-[0_-8px_40px_rgba(15,23,42,0.18)] ring-1 ring-slate-200/80">
        <div
          className="flex cursor-grab flex-col items-center py-3 active:cursor-grabbing"
          onPointerDown={(e) => {
            startY.current = e.clientY;
            startHeight.current = height;
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerUp={(e) => {
            if (startY.current == null) return;
            snapFromDelta(e.clientY - startY.current);
            startY.current = null;
          }}
          onPointerCancel={() => {
            startY.current = null;
          }}
        >
          <div className="h-1.5 w-12 rounded-full bg-slate-300" />
          <p className="mt-2 text-[11px] font-medium text-slate-400">
            Puxe para expandir a lista
          </p>
        </div>
        <div className="min-h-0 flex-1">
          <SearchSidebar {...props} className="border-r-0" />
        </div>
      </div>
    </div>
  );
}
