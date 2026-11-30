"use client";

import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { api } from "@/lib/api";
import { RegionItem } from "@/lib/types";

interface Props {
  provinces: RegionItem[];
  provinceId: string;
  regencyId: string;
  onProvince: (val: string) => void;
  onRegency: (val: string) => void;
}

export default function LocationFilter({
  provinces,
  provinceId,
  regencyId,
  onProvince,
  onRegency,
}: Props) {
  const [regencies, setRegencies] = useState<RegionItem[]>([]);

  useEffect(() => {
    if (!provinceId) {
      setRegencies([]);
      return;
    }
    api<RegionItem[] | { data: RegionItem[] }>(
      `/master/regencies?provinceId=${provinceId}`
    )
      .then((res) => setRegencies(Array.isArray(res) ? res : res.data || []))
      .catch(() => setRegencies([]));
  }, [provinceId]);

  return (
    <>
      <div className="relative min-w-0 flex-1">
        <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
        <select
          className="h-9 w-full truncate rounded-lg border border-slate-200 bg-slate-50/70 pl-7 pr-2 text-xs text-slate-700 outline-none transition focus:border-brand-blue focus:bg-white focus:ring-2 focus:ring-blue-100"
          value={provinceId}
          onChange={(e) => {
            onProvince(e.target.value);
            onRegency("");
          }}
        >
          <option value="">Semua Provinsi</option>
          {provinces.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div className="relative min-w-0 flex-1">
        <MapPin className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
        <select
          className="h-9 w-full truncate rounded-lg border border-slate-200 bg-slate-50/70 pl-7 pr-2 text-xs text-slate-700 outline-none transition disabled:opacity-60 focus:border-brand-blue focus:bg-white focus:ring-2 focus:ring-blue-100"
          value={regencyId}
          onChange={(e) => onRegency(e.target.value)}
          disabled={!provinceId}
        >
          <option value="">Semua Kota/Kabu...</option>
          {regencies.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}