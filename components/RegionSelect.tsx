'use client';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { titleCaseRegion } from '@/lib/format';
import { RegionItem } from '@/lib/types';

export interface RegionValue {
  provinceId: string;
  regencyId: string;
  districtId: string;
  villageId: string;
}

export const emptyRegion: RegionValue = { provinceId: '', regencyId: '', districtId: '', villageId: '' };

interface Props {
  value: RegionValue;
  onChange: (next: RegionValue) => void;
  /** Provinsi, kota/kabupaten & kecamatan wajib diisi (kelurahan/desa selalu opsional). */
  required?: boolean;
  disabled?: boolean;
}

const selectCls =
  'input appearance-none bg-white pr-9 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400';

const Star = () => <span className="ml-0.5 font-bold text-red-600">*</span>;

function Chevron() {
  return (
    <svg
      className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
    >
      <path d="M5 8l5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Pilihan wilayah berjenjang: Provinsi -> Kota/Kabupaten -> Kecamatan -> Kelurahan/Desa.
 * Data diambil dari /master/provinces, /regencies, /districts, /villages (tabel reg_*).
 * Aman dipakai dengan nilai awal (mode edit): daftar tiap level dimuat otomatis dari id yang sudah terisi.
 */
export default function RegionSelect({ value, onChange, required = true, disabled = false }: Props) {
  const [provinces, setProvinces] = useState<RegionItem[]>([]);
  const [regencies, setRegencies] = useState<RegionItem[]>([]);
  const [districts, setDistricts] = useState<RegionItem[]>([]);
  const [villages, setVillages] = useState<RegionItem[]>([]);
  const [loading, setLoading] = useState<'' | 'regency' | 'district' | 'village'>('');

  const { provinceId, regencyId, districtId } = value;

  useEffect(() => {
    api<{ data: RegionItem[] }>('/master/provinces')
      .then((r) => setProvinces(r.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!provinceId) {
      setRegencies([]);
      return;
    }
    setLoading('regency');
    api<{ data: RegionItem[] }>(`/master/regencies?provinceId=${provinceId}`)
      .then((r) => !cancelled && setRegencies(r.data))
      .catch(() => !cancelled && setRegencies([]))
      .finally(() => !cancelled && setLoading(''));
    return () => {
      cancelled = true;
    };
  }, [provinceId]);

  useEffect(() => {
    let cancelled = false;
    if (!regencyId) {
      setDistricts([]);
      return;
    }
    setLoading('district');
    api<{ data: RegionItem[] }>(`/master/districts?regencyId=${regencyId}`)
      .then((r) => !cancelled && setDistricts(r.data))
      .catch(() => !cancelled && setDistricts([]))
      .finally(() => !cancelled && setLoading(''));
    return () => {
      cancelled = true;
    };
  }, [regencyId]);

  useEffect(() => {
    let cancelled = false;
    if (!districtId) {
      setVillages([]);
      return;
    }
    setLoading('village');
    api<{ data: RegionItem[] }>(`/master/villages?districtId=${districtId}`)
      .then((r) => !cancelled && setVillages(r.data))
      .catch(() => !cancelled && setVillages([]))
      .finally(() => !cancelled && setLoading(''));
    return () => {
      cancelled = true;
    };
  }, [districtId]);

  const opts = (list: RegionItem[]) =>
    list.map((x) => (
      <option key={x.id} value={x.id}>
        {titleCaseRegion(x.name)}
      </option>
    ));

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <label className="label">
          Provinsi {required && <Star />}
        </label>
        <div className="relative">
          <select
            className={selectCls}
            value={provinceId}
            disabled={disabled}
            required={required}
            onChange={(e) => onChange({ ...emptyRegion, provinceId: e.target.value })}
          >
            <option value="">-- Pilih Provinsi --</option>
            {opts(provinces)}
          </select>
          <Chevron />
        </div>
      </div>

      <div>
        <label className="label">
          Kota / Kabupaten {required && <Star />}
        </label>
        <div className="relative">
          <select
            className={selectCls}
            value={regencyId}
            disabled={disabled || !provinceId}
            required={required}
            onChange={(e) => onChange({ ...value, regencyId: e.target.value, districtId: '', villageId: '' })}
          >
            <option value="">
              {!provinceId ? 'Pilih provinsi terlebih dahulu' : loading === 'regency' ? 'Memuat...' : '-- Pilih Kota / Kabupaten --'}
            </option>
            {opts(regencies)}
          </select>
          <Chevron />
        </div>
      </div>

      <div>
        <label className="label">
          Kecamatan {required && <Star />}
        </label>
        <div className="relative">
          <select
            className={selectCls}
            value={districtId}
            disabled={disabled || !regencyId}
            required={required}
            onChange={(e) => onChange({ ...value, districtId: e.target.value, villageId: '' })}
          >
            <option value="">
              {!regencyId ? 'Pilih kota/kabupaten terlebih dahulu' : loading === 'district' ? 'Memuat...' : '-- Pilih Kecamatan --'}
            </option>
            {opts(districts)}
          </select>
          <Chevron />
        </div>
      </div>

      <div>
        <label className="label">Kelurahan / Desa</label>
        <div className="relative">
          <select
            className={selectCls}
            value={value.villageId}
            disabled={disabled || !districtId}
            onChange={(e) => onChange({ ...value, villageId: e.target.value })}
          >
            <option value="">
              {!districtId ? 'Pilih kecamatan terlebih dahulu' : loading === 'village' ? 'Memuat...' : '-- Pilih Kelurahan / Desa --'}
            </option>
            {opts(villages)}
          </select>
          <Chevron />
        </div>
      </div>
    </div>
  );
}
