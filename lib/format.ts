export const roleLabel: Record<string, string> = {
  candidate: 'Kandidat',
  company: 'Perusahaan',
  admin: 'Admin',
  super_admin: 'Super Admin',
};

export const statusLabel: Record<string, string> = {
  draft: 'Draft',
  open: 'Dibuka',
  closed: 'Ditutup',
  submitted: 'Terkirim',
  reviewed: 'Ditinjau',
  interview: 'Interview',
  accepted: 'Diterima',
  rejected: 'Ditolak',
};

export const statusColor: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-600 border-slate-200',
  open: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-rose-50 text-rose-700 border-rose-200',
  submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  reviewed: 'bg-sky-50 text-sky-700 border-sky-200',
  interview: 'bg-amber-50 text-amber-700 border-amber-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const planBadge: Record<string, string> = {
  free: 'bg-slate-100 text-slate-700 border-slate-200',
  pro: 'bg-blue-50 text-brand-blue border-blue-200',
  enterprise: 'bg-amber-50 text-amber-700 border-amber-200',
};

export const dateID = (s?: string | null) =>
  s
    ? new Date(s).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '-';

const rp = (n: number) => 'Rp ' + n.toLocaleString('id-ID');

export function salary(min: number | null, max: number | null, hideSalary?: boolean | number | null) {
  if (Boolean(hideSalary)) return 'Gaji tidak ditampilkan';
  if (min && max) return `${rp(min)} – ${rp(max)}`;
  if (min) return `Mulai ${rp(min)}`;
  if (max) return `Hingga ${rp(max)}`;
  return 'Gaji kompetitif';
}

/** Format input angka menjadi pemisah ribuan titik otomatis: "6000000" -> "6.000.000" */
export function formatRupiahInput(value?: string | number | null): string {
  if (value === undefined || value === null || value === '') return '';
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

/** Ambil hanya digit angka untuk dikirim ke backend: "6.000.000" -> "6000000" */
export function parseRupiahInput(value: string): string {
  return value.replace(/\D/g, '');
}

// ===== Nama wilayah =====
// Data wilayah (reg_provinces, reg_regencies) tersimpan HURUF BESAR, mis. "DKI JAKARTA", "KOTA ADM. JAKARTA PUSAT".
// Helper ini mengubahnya jadi "DKI Jakarta", "Kota Adm. Jakarta Pusat". Nama yang sudah campuran huruf dibiarkan.
const REGION_KEEP_UPPER = new Set(['DKI', 'DI', 'NTB', 'NTT']);

export function titleCaseRegion(name?: string | null): string {
  if (!name) return '';
  if (name !== name.toUpperCase()) return name; // sudah campuran huruf (mis. nama kecamatan)
  return name
    .toLowerCase()
    .split(' ')
    .map((w) => {
      const up = w.toUpperCase();
      if (REGION_KEEP_UPPER.has(up)) return up;
      // "kep." -> "Kep.", "adm." -> "Adm.", "(...)" tetap aman
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ');
}

export function joinRegion(parts: Array<string | null | undefined>): string {
  return parts
    .filter((x): x is string => Boolean(x))
    .map(titleCaseRegion)
    .join(', ');
}