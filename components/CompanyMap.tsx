"use client";

import { useEffect, useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMap,
  useMapEvents,
  ZoomControl,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Company } from "@/types/company";
import { fallbackTiles, primaryTiles, type TileLayerConfig } from "@/lib/mapStyle";
import { CompanyCard } from "./CompanyCard";

interface CompanyMapProps {
  companies: Company[];
  selected: Company | null;
  onSelect: (company: Company | null) => void;
  bottomInset?: number;
}

const DEFAULT_CENTER: [number, number] = [-23.5885, -46.6835];
const DEFAULT_ZOOM = 14;

type PinMode = "dot" | "labeled";

function createPinIcon(
  name: string,
  active: boolean,
  uncertain: boolean,
  mode: PinMode,
) {
  const color = active ? "#0f766e" : uncertain ? "#d97706" : "#1e293b";
  const safeName = name
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
  const mark = uncertain ? " ?" : "";

  if (mode === "dot") {
    const size = active ? 16 : 11;
    const ring = active ? 3 : 2;
    return L.divIcon({
      className: "company-pin",
      html: `<div style="width:${size}px;height:${size}px;border-radius:999px;background:${color};border:${ring}px solid #fff;box-shadow:0 1px 4px rgba(15,23,42,.28)"></div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }

  const labelBg = active ? color : uncertain ? "#fffbeb" : "#ffffff";
  const labelFg = active ? "#ffffff" : uncertain ? "#92400e" : "#334155";
  const border = active ? color : uncertain ? "#fcd34d" : "#e2e8f0";

  return L.divIcon({
    className: "company-pin",
    html: `<div style="display:flex;flex-direction:column;align-items:center;pointer-events:none">
      <span style="background:${labelBg};color:${labelFg};border:1px solid ${border};border-radius:999px;padding:3px 9px;font:600 11px/1.2 system-ui,sans-serif;box-shadow:0 2px 8px rgba(15,23,42,.18);white-space:nowrap;max-width:180px;overflow:hidden;text-overflow:ellipsis">${safeName}${mark}</span>
      <span style="width:14px;height:14px;margin-top:4px;border-radius:999px;background:${color};border:2px solid #fff;box-shadow:0 2px 6px rgba(15,23,42,.25)"></span>
    </div>`,
    iconSize: [180, 40],
    iconAnchor: [90, 40],
  });
}

function FitBounds({
  companies,
  bottomInset,
}: {
  companies: Company[];
  bottomInset: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (companies.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      return;
    }

    if (companies.length === 1) {
      map.setView([companies[0].lat, companies[0].lng], 16, { animate: true });
      return;
    }

    // Com muitas empresas, não abre o zoom demais — evita “nuvem” ilegível
    const bounds = L.latLngBounds(
      companies.map((c) => [c.lat, c.lng] as [number, number]),
    );
    map.fitBounds(bounds, {
      paddingTopLeft: [48, 64],
      paddingBottomRight: [48, 64 + bottomInset],
      maxZoom: companies.length > 40 ? 14 : 15,
      animate: true,
    });
  }, [companies, bottomInset, map]);

  return null;
}

function FlyToSelected({
  selected,
  bottomInset,
}: {
  selected: Company | null;
  bottomInset: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (!selected) return;
    map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 16), {
      duration: 0.55,
    });
    if (bottomInset > 0) {
      map.panBy([0, bottomInset / 5], { animate: true });
    }
  }, [selected, bottomInset, map]);

  return null;
}

function Basemap({
  tiles,
  onTileError,
}: {
  tiles: TileLayerConfig;
  onTileError: () => void;
}) {
  return (
    <TileLayer
      key={tiles.url}
      url={tiles.url}
      attribution={tiles.attribution}
      maxZoom={tiles.maxZoom}
      subdomains={tiles.subdomains}
      eventHandlers={{
        tileerror: () => onTileError(),
      }}
    />
  );
}

function DeselectOnMapClick({ onDeselect }: { onDeselect: () => void }) {
  useMapEvents({
    click: () => onDeselect(),
  });
  return null;
}

export function CompanyMap({
  companies,
  selected,
  onSelect,
  bottomInset = 0,
}: CompanyMapProps) {
  const [tiles, setTiles] = useState<TileLayerConfig>(primaryTiles);
  const [fallbackUsed, setFallbackUsed] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const ordered = useMemo(() => {
    // Selecionado / hover por cima dos outros pins
    return [...companies].sort((a, b) => {
      const score = (c: Company) =>
        c.id === selected?.id ? 2 : c.id === hoveredId ? 1 : 0;
      return score(a) - score(b);
    });
  }, [companies, selected?.id, hoveredId]);

  return (
    <div className="relative h-full w-full bg-[#e8eef3]">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        className="h-full w-full z-0"
        scrollWheelZoom
        zoomControl={false}
      >
        <Basemap
          tiles={tiles}
          onTileError={() => {
            if (fallbackUsed) return;
            setFallbackUsed(true);
            setTiles(fallbackTiles);
          }}
        />
        <ZoomControl position="topright" />
        <DeselectOnMapClick onDeselect={() => onSelect(null)} />
        <FitBounds companies={companies} bottomInset={bottomInset} />
        <FlyToSelected selected={selected} bottomInset={bottomInset} />

        {ordered.map((company) => {
          const active = selected?.id === company.id;
          const hovered = hoveredId === company.id;
          const showLabel = active || hovered;
          return (
            <Marker
              key={company.id}
              position={[company.lat, company.lng]}
              zIndexOffset={active ? 1000 : hovered ? 500 : 0}
              icon={createPinIcon(
                company.name,
                active,
                Boolean(company.addressUncertain),
                showLabel ? "labeled" : "dot",
              )}
              eventHandlers={{
                click: (e) => {
                  L.DomEvent.stopPropagation(e.originalEvent);
                  onSelect(company);
                },
                mouseover: () => setHoveredId(company.id),
                mouseout: () =>
                  setHoveredId((id) => (id === company.id ? null : id)),
              }}
            />
          );
        })}
      </MapContainer>

      {selected ? (
        <div
          className="pointer-events-none absolute z-[1100] px-3"
          style={{
            left: 12,
            bottom: Math.max(16, bottomInset + 12),
            right: 12,
            maxWidth: 340,
          }}
        >
          <div className="pointer-events-auto max-w-[340px]">
            <CompanyCard
              company={selected}
              onClose={() => onSelect(null)}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
