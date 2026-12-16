'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crown,
  ExternalLink,
  Eye,
  FileCheck2,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { api, errMsg, FILE_BASE, openProtectedFile, qs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateID, planBadge, joinRegion, titleCaseRegion } from '@/lib/format';
import { CandidateExperience, Company, Meta } from '@/lib/types';
import Pagination from '@/components/Pagination';
import StatusBadge from '@/components/StatusBadge';

interface MasterOption {
  id: number | string;
  name: string;
}

const EDUCATION_OPTIONS: MasterOption[] = [
  { id: 'SMA/SMK', name: 'SMA / SMK' },
  { id: 'D1/D2', name: 'D1 / D2' },
  { id: 'D3', name: 'D3 (Diploma)' },
  { id: 'D4 / S1', name: 'D4 / S1 (Sarjana)' },
  { id: 'S2', name: 'S2 (Magister)' },
  { id: 'S3', name: 'S3 (Doktor)' },
];

const EXPERIENCE_OPTIONS: MasterOption[] = [
  { id: '0', name: 'Fresh Graduate (0 thn)' },
  { id: '1-2', name: '1 – 2 Tahun' },
  { id: '3-5', name: '3 – 5 Tahun' },
  { id: '5+', name: 'Lebih dari 5 Tahun' },
];

interface CandidateApplicationItem {
  id: number;
  status: string;
  applied_at: string;
  job_title: string;
  company_id?: number;
  company_name: string;
}

interface CandidateAdminRow {
  id: number;
  name: string;
  email: string;
  is_active: number;
  created_at: string;
  photo_path?: string | null;
  photo_url?: string | null;
  avatar_path?: string | null;
  avatar_url?: string | null;
  profile_photo?: string | null;
  photo?: string | null;
  phone: string | null;
  gender?: 'Laki-laki' | 'Perempuan' | null;
  birth_date?: string | null;
  address?: string | null;
  headline: string | null;
  summary?: string | null;
  education_level: string | null;
  institution: string | null;
  major: string | null;
  graduation_year?: string | null;
  additional_educations?: any[];
  skills: string | null;
  certifications?: string | null;
  certification_items?: any[];
  portfolio_url?: string | null;
  portfolio_path?: string | null;
  portfolio_file_name?: string | null;
  portfolio_items?: any[];
  linkedin_url?: string | null;
  social_media_url?: string | null;
  social_media_items?: any[];
  cv_path: string | null;
  province_id?: number | string | null;
  regency_id?: number | string | null;
  province_name: string | null;
  regency_name?: string | null;
  district_name?: string | null;
  village_name?: string | null;
  experiences?: CandidateExperience[];
  applications: CandidateApplicationItem[];
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'approve' | 'warning' | 'danger';
  onConfirm: () => Promise<void>;
}

interface DropdownCoords {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxListHeight: number;
}

function SidebarMultiSelect({
  label,
  placeholder,
  options,
  selected,
  onChange,
  searchable = false,
}: {
  label?: string;
  placeholder: string;
  options: MasterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [innerQuery, setInnerQuery] = useState('');
  const [coords, setCoords] = useState<DropdownCoords>({
    left: 0,
    width: 220,
    top: 0,
    maxListHeight: 180,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const gap = 6;
    const chromeHeight = searchable ? 76 : 40;
    const spaceBelow = window.innerHeight - rect.bottom - gap - 12;
    const spaceAbove = rect.top - gap - 12;
    const preferredMenuHeight = 236;
    const effectiveWidth = Math.max(rect.width, 210);
    const maxLeft = Math.max(12, window.innerWidth - effectiveWidth - 12);
    const safeLeft = Math.min(rect.left, maxLeft);

    const shouldOpenUpward = spaceBelow < preferredMenuHeight && spaceAbove > spaceBelow;

    if (shouldOpenUpward) {
      const usableHeight = Math.max(120, Math.min(preferredMenuHeight, spaceAbove));
      setCoords({
        left: safeLeft,
        width: effectiveWidth,
        bottom: window.innerHeight - rect.top + gap,
        maxListHeight: Math.max(76, usableHeight - chromeHeight),
      });
    } else {
      const usableHeight = Math.max(120, Math.min(preferredMenuHeight, spaceBelow));
      setCoords({
        left: safeLeft,
        width: effectiveWidth,
        top: rect.bottom + gap,
        maxListHeight: Math.max(76, usableHeight - chromeHeight),
      });
    }
  }, [searchable]);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      updatePosition();
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, updatePosition]);

  const visibleOptions = useMemo(() => {
    if (!searchable || !innerQuery.trim()) return options;
    const q = innerQuery.toLowerCase();
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, searchable, innerQuery]);

  const toggleItem = (val: string) => {
    if (selected.includes(val)) {
      onChange(selected.filter((item) => item !== val));
    } else {
      onChange([...selected, val]);
    }
  };

  const buttonText =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? options.find((o) => String(o.id) === selected[0])?.name || selected[0]
        : `${selected.length} dipilih`;

  const dropdownMenu =
    open && typeof document !== 'undefined'
      ? createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              left: `${coords.left}px`,
              width: `${coords.width}px`,
              ...(coords.top !== undefined ? { top: `${coords.top}px` } : {}),
              ...(coords.bottom !== undefined ? { bottom: `${coords.bottom}px` } : {}),
            }}
            className="z-[90] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            {searchable && (
              <div className="border-b border-slate-100 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={innerQuery}
                    onChange={(e) => setInnerQuery(e.target.value)}
                    placeholder="Cari..."
                    className="h-7 w-full rounded-lg border border-slate-200 bg-slate-50 pl-7 pr-2 text-xs text-slate-700 outline-none focus:border-brand-blue focus:bg-white"
                  />
                </div>
              </div>
            )}

            <div
              style={{ maxHeight: `${coords.maxListHeight}px` }}
              className="overflow-y-auto p-1.5"
            >
              {visibleOptions.length === 0 ? (
                <p className="py-3 text-center text-[11px] text-slate-400">Tidak ada pilihan</p>
              ) : (
                visibleOptions.map((opt) => {
                  const val = String(opt.id);
                  const checked = selected.includes(val);
                  return (
                    <label
                      key={val}
                      onClick={() => toggleItem(val)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs transition ${
                        checked
                          ? 'bg-blue-50/80 font-semibold text-brand-blue'
                          : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition ${
                          checked
                            ? 'border-brand-blue bg-brand-blue text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="truncate">{opt.name}</span>
                    </label>
                  );
                })
              )}
            </div>

            {selected.length > 0 && (
              <div className="border-t border-slate-100 bg-slate-50 px-3 py-1.5 text-right">
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  Hapus pilihan ({selected.length})
                </button>
              </div>
            )}
          </div>,
          document.body
        )
      : null;

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
          {label}
        </label>
      )}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => {
          updatePosition();
          setOpen((prev) => !prev);
        }}
        className={`flex h-9 w-full items-center justify-between rounded-xl border px-3 text-left text-xs transition ${
          open || selected.length > 0
            ? 'border-brand-blue bg-blue-50/50 font-semibold text-brand-blue'
            : 'border-slate-200 bg-white font-medium text-slate-700 hover:border-slate-300'
        }`}
      >
        <span className="truncate pr-2">{buttonText}</span>
        <div className="flex shrink-0 items-center gap-1.5">
          {selected.length > 0 && (
            <span className="rounded-full bg-brand-blue px-1.5 py-0.2 text-[10px] font-bold text-white">
              {selected.length}
            </span>
          )}
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
              open ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>
      {dropdownMenu}
    </div>
  );
}

function calcExperienceMonths(experiences?: CandidateExperience[]): number {
  if (!Array.isArray(experiences) || experiences.length === 0) return 0;
  const now = new Date();
  let total = 0;
  experiences.forEach((exp) => {
    if (!exp.start_date) return;
    const start = new Date(exp.start_date);
    const end = exp.is_current || !exp.end_date ? now : new Date(exp.end_date);
    if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
      const months =
        (end.getFullYear() - start.getFullYear()) * 12 +
        (end.getMonth() - start.getMonth());
      if (months > 0) total += months;
    }
  });
  return total;
}

function formatExperienceDuration(months: number): string {
  if (months <= 0) return 'Fresh Graduate';
  const yrs = Math.floor(months / 12);
  const mos = months % 12;
  const parts = [yrs > 0 ? `${yrs} tahun` : '', mos > 0 ? `${mos} bulan` : '']
    .filter(Boolean)
    .join(' ');
  return `Pengalaman ${parts}`;
}

function formatNpwpDisplay(raw?: string | null): string {
  if (!raw) return '-';
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  if (digits.length === 16) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 8)}.${digits.slice(8, 12)}.${digits.slice(12, 16)}`;
  }
  if (digits.length === 15) {
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}.${digits.slice(8, 9)}-${digits.slice(9, 12)}.${digits.slice(12, 15)}`;
  }
  return raw;
}

function formatWhatsAppUrl(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function buildEmailHref(email: string, subject?: string) {
  const to = encodeURIComponent(email);
  const su = encodeURIComponent(subject || 'Informasi Akun Jalurtumbuh Jobs');
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}`;
}

function parseJsonArray<T>(val: unknown): T[] {
  if (Array.isArray(val)) return val as T[];
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function resolveFileUrl(path?: string | null) {
  if (!path) return '';
  return path.startsWith('http') ? path : `${FILE_BASE}${path}`;
}

function getCandidatePhoto(cand: any): string {
  const raw =
    cand?.photo_path ||
    cand?.photo_url ||
    cand?.avatar_path ||
    cand?.avatar_url ||
    cand?.profile_photo ||
    cand?.photo ||
    '';
  return resolveFileUrl(raw);
}

function normalizeCandidateRow(raw: any): CandidateAdminRow {
  const rawApps = parseJsonArray<any>(
    raw?.applications ?? raw?.job_applications ?? raw?.applied_jobs ?? []
  );

  const normalizedApps: CandidateApplicationItem[] = rawApps.map((app: any, idx: number) => ({
    id: Number(app?.id ?? idx + 1),
    status: app?.status || 'submitted',
    applied_at: app?.applied_at || app?.created_at || '',
    job_title: app?.job_title || app?.recruitment_title || app?.title || '-',
    company_id: app?.company_id,
    company_name: app?.company_name || app?.company?.name || 'Perusahaan',
  }));

  const rawExps = parseJsonArray<CandidateExperience>(
    raw?.experiences ?? raw?.candidate_experiences ?? []
  );

  return {
    ...raw,
    experiences: rawExps,
    applications: normalizedApps,
  };
}

export default function AdminPortalPage() {
  const { user, loading: authLoading, login } = useAuth();

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state (2 Menu: 'companies' | 'candidates')
  const [activeMenu, setActiveMenu] = useState<'companies' | 'candidates'>('companies');
  const [verifiedFilter, setVerifiedFilter] = useState<'' | '0' | '1'>('');
  const [candidateActiveFilter, setCandidateActiveFilter] = useState<'' | '1' | '0'>('');
  const [q, setQ] = useState('');
  const [companies, setCompanies] = useState<Company[]>([]);
  const [candidates, setCandidates] = useState<CandidateAdminRow[]>([]);
  const [provinces, setProvinces] = useState<MasterOption[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Filter Sidebar Kandidat
  const [selectedExpRanges, setSelectedExpRanges] = useState<string[]>([]);
  const [selectedEducations, setSelectedEducations] = useState<string[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);

  // Custom confirmation dialog
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [confirmProcessing, setConfirmProcessing] = useState(false);

  // Modal edit paket perusahaan
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [plan, setPlan] = useState<'free' | 'pro' | 'enterprise'>('free');
  const [maxJobs, setMaxJobs] = useState(10);
  const [canViewCv, setCanViewCv] = useState(true);
  const [isVerified, setIsVerified] = useState(true);

  // Modal detail perusahaan & detail kandidat
  const [detailCompany, setDetailCompany] = useState<Company | null>(null);
  const [detailCandidate, setDetailCandidate] = useState<CandidateAdminRow | null>(null);

  const isAuthorized = !!user && (user.role === 'admin' || user.role === 'super_admin');

  // Kunci scrollbar vertikal agar halaman tidak bergeser ke kiri/kanan saat tinggi tabel berubah
  useEffect(() => {
    const prevOverflowY = document.documentElement.style.overflowY;
    document.documentElement.style.overflowY = 'scroll';
    return () => {
      document.documentElement.style.overflowY = prevOverflowY;
    };
  }, []);

  // Load master provinsi sekali saat authorized
  useEffect(() => {
    if (!isAuthorized) return;
    api<{ data: MasterOption[] }>('/master/provinces')
      .catch(() =>
        api<{ provinces: MasterOption[] }>('/master/all').then((r) => ({
          data: r.provinces ?? [],
        }))
      )
      .then((res) => {
        if (Array.isArray(res?.data)) {
          setProvinces(
            res.data.map((p) => ({
              id: String(p.id),
              name: titleCaseRegion(p.name),
            }))
          );
        }
      })
      .catch(() => {});
  }, [isAuthorized]);

  const switchMenu = (menu: 'companies' | 'candidates') => {
    if (activeMenu === menu) return;
    setActiveMenu(menu);
    setQ('');
    setMsg('');
    setError('');
  };

  const loadData = useCallback(
    async (page = 1) => {
      if (!isAuthorized) return;
      setLoadingData(true);
      setError('');
      try {
        if (activeMenu === 'companies') {
          const res = await api<{ data: Company[]; meta: Meta }>(
            '/admin/companies' +
              qs({
                q: q || undefined,
                isVerified: verifiedFilter !== '' ? verifiedFilter : undefined,
                page,
                limit: 10,
              })
          );
          setCompanies(res.data);
          setMeta(res.meta);
        } else {
          const res = await api<{ data: any[]; meta: Meta }>(
            '/admin/candidates' +
              qs({
                q: q || undefined,
                includeApplications: 1,
                page,
                limit: 25,
              })
          );
          const normalized = Array.isArray(res.data)
            ? res.data.map(normalizeCandidateRow)
            : [];
          setCandidates(normalized);
          setMeta(res.meta);
        }
      } catch (e) {
        setError(errMsg(e));
      } finally {
        setLoadingData(false);
      }
    },
    [isAuthorized, activeMenu, q, verifiedFilter]
  );

  useEffect(() => {
    if (isAuthorized) {
      loadData(1);
    }
  }, [isAuthorized, loadData]);

  // Saat admin buka modal detail kandidat, coba ambil detail lengkap jika endpoint tersedia
  const handleOpenCandidateDetail = async (cand: CandidateAdminRow) => {
    setDetailCandidate(cand);
    try {
      const detailRes = await api<{ data: any }>(`/admin/candidates/${cand.id}`);
      if (detailRes?.data) {
        const merged = normalizeCandidateRow({
          ...cand,
          ...detailRes.data,
          applications:
            detailRes.data.applications?.length ||
            detailRes.data.job_applications?.length
              ? detailRes.data.applications ?? detailRes.data.job_applications
              : cand.applications,
        });
        setDetailCandidate(merged);
        setCandidates((prev) => prev.map((item) => (item.id === cand.id ? merged : item)));
      }
    } catch {
      // Abaikan jika endpoint GET /admin/candidates/:id belum tersedia
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      await login(email, password, 'admin');
    } catch (e) {
      setLoginError(errMsg(e));
    } finally {
      setLoginLoading(false);
    }
  };

  const executeConfirm = async () => {
    if (!confirmDialog) return;
    setConfirmProcessing(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } finally {
      setConfirmProcessing(false);
    }
  };

  const handleToggleCompanyVerify = (c: Company, nextVerified: boolean) => {
    const picVerified = Number((c as any).pic_email_verified ?? 1) === 1;
    if (nextVerified && !picVerified) {
      setError(`Perusahaan "${c.name}" belum bisa disetujui karena email PIC belum diverifikasi.`);
      return;
    }

    setConfirmDialog({
      title: nextVerified ? 'Setujui Akun Perusahaan' : 'Batalkan Persetujuan Perusahaan',
      message: nextVerified
        ? `Apakah Anda yakin ingin menyetujui "${c.name}"? Setelah disetujui, perusahaan dapat langsung mempublikasikan lowongan kerja.`
        : `Apakah Anda yakin ingin mencabut status persetujuan "${c.name}"? Perusahaan tidak akan dapat memasang lowongan baru hingga disetujui kembali.`,
      confirmLabel: nextVerified ? 'Ya, Setujui Perusahaan' : 'Ya, Batalkan Verifikasi',
      variant: nextVerified ? 'approve' : 'warning',
      onConfirm: async () => {
        setApprovingId(c.id);
        setError('');
        setMsg('');
        try {
          await api(`/admin/companies/${c.id}`, {
            method: 'PATCH',
            body: { isVerified: nextVerified },
          });
          setMsg(
            nextVerified
              ? `Perusahaan "${c.name}" berhasil disetujui dan kini aktif!`
              : `Status verifikasi "${c.name}" diubah menjadi menunggu persetujuan.`
          );
          setDetailCompany((prev) =>
            prev && prev.id === c.id ? { ...prev, is_verified: nextVerified ? 1 : 0 } : prev
          );
          await loadData(meta?.page ?? 1);
        } catch (e) {
          setError(errMsg(e));
        } finally {
          setApprovingId(null);
        }
      },
    });
  };

  const openCompanyFeatureModal = (c: Company) => {
    setEditingCompany(c);
    setPlan(c.subscription_plan);
    setMaxJobs(c.max_active_jobs);
    setCanViewCv(c.can_view_cv === 1);
    setIsVerified(c.is_verified === 1);
  };

  const saveCompanyFeatures = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;
    setError('');
    setMsg('');
    try {
      await api(`/admin/companies/${editingCompany.id}`, {
        method: 'PATCH',
        body: {
          subscriptionPlan: plan,
          maxActiveJobs: Number(maxJobs),
          canViewCv,
          isVerified,
        },
      });
      setEditingCompany(null);
      setMsg('Paket & status persetujuan perusahaan berhasil diperbarui!');
      loadData(meta?.page ?? 1);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const deleteCompany = (c: Company) => {
    setConfirmDialog({
      title: 'Hapus Perusahaan Permanen',
      message: `Hapus data perusahaan "${c.name}" secara permanen? Seluruh lowongan dan data terkait perusahaan ini akan ikut terhapus.`,
      confirmLabel: 'Ya, Hapus Permanen',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await api(`/admin/companies/${c.id}`, { method: 'DELETE' });
          setMsg(`Perusahaan "${c.name}" berhasil dihapus.`);
          if (detailCompany?.id === c.id) setDetailCompany(null);
          await loadData(meta?.page ?? 1);
        } catch (e) {
          setError(errMsg(e));
        }
      },
    });
  };

  const toggleCandidateActive = async (c: CandidateAdminRow) => {
    try {
      const nextActive = c.is_active !== 1;
      await api(`/admin/candidates/${c.id}`, {
        method: 'PATCH',
        body: { isActive: nextActive },
      });
      setMsg(
        nextActive
          ? `Akun kandidat "${c.name}" berhasil diaktifkan.`
          : `Akun kandidat "${c.name}" berhasil dinonaktifkan.`
      );
      setDetailCandidate((prev) =>
        prev && prev.id === c.id ? { ...prev, is_active: nextActive ? 1 : 0 } : prev
      );
      loadData(meta?.page ?? 1);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const deleteCandidate = (cand: CandidateAdminRow) => {
    setConfirmDialog({
      title: 'Hapus Akun Kandidat',
      message: `Hapus akun kandidat "${cand.name}" (${cand.email}) beserta seluruh riwayat lamarannya?`,
      confirmLabel: 'Ya, Hapus Kandidat',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await api(`/admin/candidates/${cand.id}`, { method: 'DELETE' });
          setMsg(`User kandidat "${cand.name}" berhasil dihapus.`);
          if (detailCandidate?.id === cand.id) setDetailCandidate(null);
          await loadData(meta?.page ?? 1);
        } catch (e) {
          setError(errMsg(e));
        }
      },
    });
  };

  // Filter kandidat berdasarkan tab status + sidebar kiri
  const filteredCandidates = useMemo(() => {
    return candidates.filter((cand) => {
      if (candidateActiveFilter === '1' && cand.is_active !== 1) return false;
      if (candidateActiveFilter === '0' && cand.is_active === 1) return false;

      if (selectedExpRanges.length > 0) {
        const yrs = calcExperienceMonths(cand.experiences) / 12;
        const matchesAnyExp = selectedExpRanges.some((range) => {
          if (range === '0') return yrs <= 0;
          if (range === '1-2') return yrs > 0 && yrs <= 2;
          if (range === '3-5') return yrs > 2 && yrs <= 5;
          if (range === '5+') return yrs > 5;
          return false;
        });
        if (!matchesAnyExp) return false;
      }

      if (selectedEducations.length > 0) {
        const edu = (cand.education_level || '').toLowerCase();
        const matchesEdu = selectedEducations.some((target) => {
          const t = target.toLowerCase();
          if (t === 'd4 / s1')
            return edu.includes('s1') || edu.includes('d4') || edu.includes('sarjana');
          if (t === 'sma/smk') return edu.includes('sma') || edu.includes('smk');
          if (t === 'd1/d2') return edu.includes('d1') || edu.includes('d2');
          return edu.includes(t);
        });
        if (!matchesEdu) return false;
      }

      if (selectedProvinces.length > 0) {
        const provName = titleCaseRegion(cand.province_name).toLowerCase();
        const matchesAnyProv = selectedProvinces.some((provId) => {
          const provObj = provinces.find((p) => String(p.id) === provId);
          const targetProvName = (provObj?.name || '').toLowerCase();

          const matchProvId =
            cand.province_id != null && String(cand.province_id) === provId;
          const matchRegencyPrefix =
            cand.regency_id != null && String(cand.regency_id).startsWith(provId);
          const matchProvName = targetProvName && provName === targetProvName;

          return matchProvId || matchRegencyPrefix || matchProvName;
        });
        if (!matchesAnyProv) return false;
      }

      return true;
    });
  }, [
    candidates,
    candidateActiveFilter,
    selectedExpRanges,
    selectedEducations,
    selectedProvinces,
    provinces,
  ]);

  const activeCandidateChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    selectedExpRanges.forEach((expId) => {
      const name = EXPERIENCE_OPTIONS.find((e) => String(e.id) === expId)?.name || expId;
      chips.push({
        key: `exp-${expId}`,
        label: name,
        onRemove: () =>
          setSelectedExpRanges((prev) => prev.filter((item) => item !== expId)),
      });
    });

    selectedEducations.forEach((eduId) => {
      const name = EDUCATION_OPTIONS.find((e) => String(e.id) === eduId)?.name || eduId;
      chips.push({
        key: `edu-${eduId}`,
        label: name,
        onRemove: () =>
          setSelectedEducations((prev) => prev.filter((item) => item !== eduId)),
      });
    });

    selectedProvinces.forEach((provId) => {
      const name = provinces.find((p) => String(p.id) === provId)?.name || provId;
      chips.push({
        key: `prov-${provId}`,
        label: name,
        onRemove: () =>
          setSelectedProvinces((prev) => prev.filter((item) => item !== provId)),
      });
    });

    return chips;
  }, [selectedExpRanges, selectedEducations, selectedProvinces, provinces]);

  const hasCandidateFilters = Boolean(q || activeCandidateChips.length > 0);

  const resetCandidateFilters = () => {
    setQ('');
    setSelectedExpRanges([]);
    setSelectedEducations([]);
    setSelectedProvinces([]);
  };

  // RENDER MODAL KONFIRMASI KUSTOM
  const renderConfirmDialog = () => {
    if (!confirmDialog || typeof document === 'undefined') return null;
    const isApprove = confirmDialog.variant === 'approve';
    const isDanger = confirmDialog.variant === 'danger';

    return createPortal(
      <div
        className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
        onClick={() => !confirmProcessing && setConfirmDialog(null)}
      >
        <div
          className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                isApprove
                  ? 'bg-emerald-100 text-emerald-600'
                  : isDanger
                  ? 'bg-rose-100 text-rose-600'
                  : 'bg-amber-100 text-amber-600'
              }`}
            >
              {isApprove ? (
                <CheckCircle2 className="h-6 w-6" />
              ) : (
                <AlertTriangle className="h-6 w-6" />
              )}
            </div>
            <div className="flex-1">
              <h3 className="text-base font-extrabold text-brand-dark">{confirmDialog.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{confirmDialog.message}</p>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              disabled={confirmProcessing}
              onClick={() => setConfirmDialog(null)}
              className="btn-outline px-4 py-2 text-xs"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={confirmProcessing}
              onClick={executeConfirm}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition disabled:opacity-50 ${
                isApprove
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : isDanger
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-amber-600 hover:bg-amber-700'
              }`}
            >
              {confirmProcessing ? 'Memproses...' : confirmDialog.confirmLabel}
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // RENDER MODAL DETAIL PROFIL & LEGALITAS PERUSAHAAN
  const renderCompanyDetailModal = (c: Company) => {
    if (typeof document === 'undefined') return null;
    const raw = c as any;
    const logoSrc = resolveFileUrl(raw?.logo_path || raw?.logo_url || raw?.logo || '');
    const npwpDocUrl: string = raw?.npwp_path || '';
    const nibDocUrl: string = raw?.nib_path || '';
    const picEmailVerified = Number(raw?.pic_email_verified ?? 1) === 1;
    const waUrl = c.phone ? formatWhatsAppUrl(c.phone) : '';
    const fullRegion = joinRegion([
      c.village_name,
      c.district_name,
      c.regency_name,
      c.province_name,
    ]);
    const picList = c.pic_emails
      ? c.pic_emails
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

    return createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => setDetailCompany(null)}
      >
        <div
          className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
                {logoSrc ? (
                  <img
                    src={logoSrc}
                    alt={`Logo ${c.name}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Building2 className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-brand-dark">
                    Profil & Legalitas: {c.name}
                  </h2>
                  {c.is_verified === 1 ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Disetujui
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                      <Clock className="h-3.5 w-3.5" /> Menunggu Persetujuan
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {c.industry || 'Bidang industri belum diisi'}
                  {c.company_size ? ` · ${c.company_size}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDetailCompany(null)}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              title="Tutup detail perusahaan"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {c.is_verified !== 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-300 bg-amber-100/80 px-6 py-3">
              <div className="text-xs text-amber-950">
                <p className="font-bold">Akun perusahaan ini sedang menunggu persetujuan Admin.</p>
                <p className="mt-0.5 text-amber-900">
                  Status Email PIC:{' '}
                  <strong>
                    {picEmailVerified ? 'Sudah Terverifikasi (Siap Disetujui)' : 'Belum Diverifikasi PIC'}
                  </strong>
                </p>
              </div>
              <button
                type="button"
                disabled={approvingId === c.id || !picEmailVerified}
                onClick={() => handleToggleCompanyVerify(c, true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {approvingId === c.id ? 'Memproses...' : 'Setujui Perusahaan Sekarang'}
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5">
              <Crown className="h-4 w-4 text-brand-blue" />
              <div className="text-xs">
                <span className="text-slate-500">Paket: </span>
                <span
                  className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    planBadge[c.subscription_plan]
                  }`}
                >
                  {c.subscription_plan}
                </span>
                <span className="ml-2 text-slate-600">
                  · Kuota: <strong>{c.active_recruitments ?? 0}/{c.max_active_jobs}</strong> lowongan · Akses CV:{' '}
                  <strong>{c.can_view_cv === 1 ? 'Buka' : 'Terkunci'}</strong>
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {c.is_verified === 1 && (
                <button
                  type="button"
                  disabled={approvingId === c.id}
                  onClick={() => handleToggleCompanyVerify(c, false)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-100/80 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-200/80"
                >
                  <XCircle className="h-3.5 w-3.5" /> Batalkan Verifikasi
                </button>
              )}
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WA Kantor
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setDetailCompany(null);
                  openCompanyFeatureModal(c);
                }}
                className="btn px-3 py-1.5 text-xs"
              >
                <Sliders className="mr-1.5 h-3.5 w-3.5" /> Atur Paket
              </button>
            </div>
          </div>

          <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Building2 className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">1. Informasi Profil Perusahaan</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-slate-400">Nama Perusahaan (PT / CV)</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{c.name}</p>
                </div>
                <div>
                  <span className="text-slate-400">Bidang Industri</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{c.industry || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Skala Perusahaan (Jumlah Karyawan)</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{c.company_size || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">No. Telepon Kantor</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{c.phone || '-'}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-slate-400">Website Perusahaan</span>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {c.website ? (
                      <a
                        href={c.website.startsWith('http') ? c.website : `https://${c.website}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-brand-blue hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> {c.website}
                      </a>
                    ) : (
                      '-'
                    )}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-slate-400">Deskripsi Perusahaan</span>
                {c.description ? (
                  <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700">
                    {c.description}
                  </p>
                ) : (
                  <p className="mt-0.5 text-slate-500">Deskripsi perusahaan belum diisi.</p>
                )}
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <FileCheck2 className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">2. Legalitas Perusahaan (NPWP & NIB)</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <span className="text-slate-400">NPWP Perusahaan</span>
                  <p className="mt-0.5 font-bold text-slate-800">{formatNpwpDisplay(c.npwp)}</p>
                  <div className="mt-2.5">
                    {npwpDocUrl ? (
                      <button
                        type="button"
                        onClick={() => openProtectedFile(npwpDocUrl).catch((e) => setError(errMsg(e)))}
                        className="btn-outline inline-flex items-center px-2.5 py-1 text-[11px]"
                      >
                        <FileText className="mr-1.5 h-3.5 w-3.5 text-brand-blue" /> Lihat Dokumen NPWP
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">File NPWP belum diunggah</span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <span className="text-slate-400">NIB (Nomor Induk Berusaha)</span>
                  <p className="mt-0.5 font-bold text-slate-800">{c.nib || '-'}</p>
                  <div className="mt-2.5">
                    {nibDocUrl ? (
                      <button
                        type="button"
                        onClick={() => openProtectedFile(nibDocUrl).catch((e) => setError(errMsg(e)))}
                        className="btn-outline inline-flex items-center px-2.5 py-1 text-[11px]"
                      >
                        <FileText className="mr-1.5 h-3.5 w-3.5 text-brand-blue" /> Lihat Dokumen NIB
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400">File NIB belum diunggah</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <MapPin className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">3. Lokasi Kantor & Akun PIC</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-slate-400">Wilayah (Kelurahan, Kecamatan, Kota/Kab, Provinsi)</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{fullRegion || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Alamat Detail Kantor</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{c.detail_address || '-'}</p>
                </div>
              </div>

              <div>
                <span className="text-slate-400">Email Akun PIC / Rekruter Terhubung</span>
                {picList.length > 0 ? (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {picList.map((picEmail, idx) => (
                      <a
                        key={idx}
                        href={buildEmailHref(picEmail, `Halo ${c.name} - Admin Jalurtumbuh Jobs`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-semibold text-brand-blue hover:border-brand-blue hover:bg-brand-light/40"
                      >
                        <Mail className="h-3.5 w-3.5" /> {picEmail}
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-0.5 font-semibold text-slate-800">-</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button type="button" onClick={() => setDetailCompany(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // RENDER MODAL DETAIL PROFIL KANDIDAT
  const renderCandidateDetailModal = (cand: CandidateAdminRow) => {
    if (typeof document === 'undefined') return null;
    const raw = cand as any;
    const photoSrc = getCandidatePhoto(cand);
    const waUrl = cand.phone ? formatWhatsAppUrl(cand.phone) : '';
    const emailHref = buildEmailHref(cand.email, 'Informasi Akun Kandidat - Jalurtumbuh Jobs');

    const extraEdus = parseJsonArray<{
      educationLevel?: string;
      education_level?: string;
      institution?: string;
      major?: string;
      graduationYear?: string;
      graduation_year?: string;
    }>(raw.additional_educations);

    let certItems = parseJsonArray<{
      id?: string;
      name: string;
      issuer?: string;
      year?: string;
      fileUrl?: string;
      file_url?: string;
      fileName?: string;
    }>(raw.certification_items);

    if (certItems.length === 0 && typeof raw.certifications === 'string' && raw.certifications.trim()) {
      try {
        const parsed = JSON.parse(raw.certifications);
        if (Array.isArray(parsed)) certItems = parsed;
      } catch {
        certItems = raw.certifications
          .split('\n')
          .map((l: string) => l.replace(/^[-•]\s*/, '').trim())
          .filter(Boolean)
          .map((line: string) => ({ name: line }));
      }
    }

    let portItems = parseJsonArray<{
      id?: string;
      title?: string;
      url?: string;
      fileUrl?: string;
      file_url?: string;
      fileName?: string;
    }>(raw.portfolio_items);

    if (portItems.length === 0 && (raw.portfolio_url || raw.portfolio_path || raw.portfolio_file_url)) {
      portItems = [
        {
          title: 'Portfolio Utama',
          url: raw.portfolio_url || '',
          fileUrl: raw.portfolio_path || raw.portfolio_file_url || '',
          fileName: raw.portfolio_file_name || '',
        },
      ];
    }

    const socialItems = parseJsonArray<{ platform?: string; url?: string }>(raw.social_media_items).filter(
      (s) => s?.url && String(s.url).trim()
    );

    let socials: { label: string; url: string }[] = [];
    if (socialItems.length > 0) {
      socials = socialItems.map((s) => ({
        label: s.platform || 'Media Sosial',
        url: String(s.url).trim(),
      }));
    } else {
      if (raw.linkedin_url) socials.push({ label: 'LinkedIn', url: raw.linkedin_url });
      if (raw.github_url) socials.push({ label: 'GitHub', url: raw.github_url });
      if (raw.instagram_url) socials.push({ label: 'Instagram', url: raw.instagram_url });
      if (raw.x_url || raw.twitter_url) socials.push({ label: 'X (Twitter)', url: raw.x_url || raw.twitter_url });
      if (raw.tiktok_url) socials.push({ label: 'TikTok', url: raw.tiktok_url });
      if (raw.social_media_url && !socials.some((s) => s.url === raw.social_media_url)) {
        socials.push({ label: 'Media Sosial', url: raw.social_media_url });
      }
    }

    const skillTags = cand.skills
      ? cand.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const domisili = [
      titleCaseRegion(raw.village_name),
      titleCaseRegion(raw.district_name),
      titleCaseRegion(raw.regency_name),
      titleCaseRegion(raw.province_name),
    ]
      .filter(Boolean)
      .join(', ');

    return createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => setDetailCandidate(null)}
      >
        <div
          className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
                {photoSrc ? (
                  <img
                    src={photoSrc}
                    alt={cand.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <User className="h-6 w-6 text-slate-400" />
                  </div>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-brand-dark">{cand.name}</h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      cand.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                    }`}
                  >
                    {cand.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                {cand.headline && (
                  <p className="mt-0.5 text-xs font-semibold text-brand-blue">{cand.headline}</p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setDetailCandidate(null)}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              title="Tutup detail kandidat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={emailHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-light/60 px-3 py-1.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
              >
                <Mail className="h-3.5 w-3.5" /> {cand.email}
              </a>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp ({cand.phone})
                </a>
              )}

              {cand.cv_path && (
                <button
                  type="button"
                  onClick={() => openProtectedFile(cand.cv_path as string).catch((e) => setError(errMsg(e)))}
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  <FileText className="mr-1.5 h-3.5 w-3.5" /> Buka CV
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => toggleCandidateActive(cand)}
              className="btn-outline px-3 py-1.5 text-xs"
            >
              {cand.is_active ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
            </button>
          </div>

          <div className="space-y-6 overflow-y-auto px-6 py-5 text-xs">
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <User className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">1. Biodata & Ringkasan Diri</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-slate-400">Nama Lengkap</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{cand.name}</p>
                </div>
                <div>
                  <span className="text-slate-400">Email</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{cand.email}</p>
                </div>
                <div>
                  <span className="text-slate-400">No. Handphone / WhatsApp</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{cand.phone || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Jenis Kelamin</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{cand.gender || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Tanggal Lahir</span>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {cand.birth_date ? dateID(String(cand.birth_date).slice(0, 10)) : '-'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Domisili</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{domisili || '-'}</p>
                </div>
              </div>

              {cand.address && (
                <div>
                  <span className="text-slate-400">Alamat Lengkap</span>
                  <p className="mt-0.5 font-medium text-slate-700">{cand.address}</p>
                </div>
              )}

              {cand.summary && (
                <div className="pt-1">
                  <span className="text-slate-400">Tentang Saya (Summary)</span>
                  <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700">
                    {cand.summary}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Briefcase className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">
                  2. Riwayat Pengalaman Kerja ({cand.experiences?.length ?? 0})
                </h3>
              </div>

              {cand.experiences && cand.experiences.length > 0 ? (
                <div className="space-y-3">
                  {cand.experiences.map((exp) => (
                    <div key={exp.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-bold text-slate-800">{exp.job_title}</h4>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Calendar className="h-3 w-3" />
                          {dateID(exp.start_date)} – {exp.is_current ? 'Sekarang' : dateID(exp.end_date)}
                        </span>
                      </div>
                      <p className="mt-0.5 font-semibold text-brand-blue">
                        {exp.company_name} {exp.employment_type ? `· ${exp.employment_type}` : ''}
                      </p>
                      {exp.description && (
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-600">{exp.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">Fresh Graduate / Belum mencantumkan riwayat pengalaman kerja.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <GraduationCap className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">3. Riwayat Pendidikan</h3>
              </div>

              {cand.education_level || cand.institution ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">{cand.institution || '-'}</span>
                      {cand.graduation_year && (
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                          Lulus {cand.graduation_year}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-slate-600">
                      {cand.education_level} {cand.major ? `· ${cand.major}` : ''}
                    </p>
                  </div>

                  {extraEdus.map((edu, idx) => (
                    <div key={idx} className="rounded-xl bg-slate-50 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">{edu.institution || '-'}</span>
                        {(edu.graduationYear || edu.graduation_year) && (
                          <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                            Lulus {edu.graduationYear || edu.graduation_year}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-slate-600">
                        {edu.educationLevel || edu.education_level} {edu.major ? `· ${edu.major}` : ''}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">Data pendidikan belum dilengkapi.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Sparkles className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">4. Keahlian / Skills</h3>
              </div>

              {skillTags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {skillTags.map((skill, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg border border-brand-blue/20 bg-brand-light/60 px-2.5 py-1 font-semibold text-brand-blue"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">Belum ada daftar keahlian.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Award className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">5. Sertifikasi & Pelatihan</h3>
              </div>

              {certItems.length > 0 ? (
                <div className="space-y-2.5">
                  {certItems.map((cert, idx) => {
                    const docUrl = resolveFileUrl(cert.fileUrl || cert.file_url);
                    return (
                      <div
                        key={cert.id ?? idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"
                      >
                        <div>
                          <p className="font-bold text-slate-800">{cert.name}</p>
                          {(cert.issuer || cert.year) && (
                            <p className="mt-0.5 text-slate-500">
                              {cert.issuer} {cert.issuer && cert.year ? '·' : ''} {cert.year}
                            </p>
                          )}
                        </div>
                        {docUrl && (
                          <a
                            href={docUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-outline px-2.5 py-1 text-[11px]"
                          >
                            <ExternalLink className="mr-1 h-3 w-3" /> Lihat Sertifikat
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-500">Tidak ada data sertifikasi.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <FolderKanban className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">6. Portfolio</h3>
              </div>

              {portItems.length > 0 ? (
                <div className="space-y-2.5">
                  {portItems.map((port, idx) => {
                    const pdfUrl = resolveFileUrl(port.fileUrl || port.file_url);
                    return (
                      <div
                        key={port.id ?? idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3"
                      >
                        <div>
                          <p className="font-bold text-slate-800">
                            {port.title?.trim() ? port.title : `Portfolio #${idx + 1}`}
                          </p>
                          {port.url && (
                            <a
                              href={port.url.startsWith('http') ? port.url : `https://${port.url}`}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-0.5 inline-flex items-center gap-1 text-brand-blue hover:underline"
                            >
                              <ExternalLink className="h-3 w-3" /> {port.url}
                            </a>
                          )}
                        </div>
                        {pdfUrl && (
                          <a
                            href={pdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-outline px-2.5 py-1 text-[11px]"
                          >
                            <FileText className="mr-1 h-3 w-3" /> {port.fileName || 'Lihat PDF Portfolio'}
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-slate-500">Tidak ada data portfolio.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Globe className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">7. Media Sosial</h3>
              </div>

              {socials.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {socials.map((s, idx) => (
                    <a
                      key={`${s.label}-${idx}`}
                      href={s.url.startsWith('http') ? s.url : `https://${s.url}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition hover:border-brand-blue hover:bg-brand-light/30"
                    >
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {s.label}
                      </span>
                      <span className="mt-0.5 inline-flex items-center gap-1.5 break-all font-semibold text-brand-blue">
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" /> {s.url}
                      </span>
                    </a>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">Tidak ada tautan media sosial.</p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Building2 className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">
                  8. Riwayat Lamaran ({cand.applications?.length ?? 0})
                </h3>
              </div>

              {cand.applications?.length ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {cand.applications.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800">{app.company_name}</p>
                        <p className="text-slate-600">
                          {app.job_title}
                          {app.applied_at ? ` · ${dateID(app.applied_at)}` : ''}
                        </p>
                      </div>
                      <StatusBadge status={app.status} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">Kandidat ini belum melamar ke perusahaan mana pun.</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button type="button" onClick={() => setDetailCandidate(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>,
      document.body
    );
  };

  // RENDER MODAL EDIT PAKET PERUSAHAAN
  const renderEditCompanyModal = () => {
    if (!editingCompany || typeof document === 'undefined') return null;

    return createPortal(
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => setEditingCompany(null)}
      >
        <form
          onSubmit={saveCompanyFeatures}
          onClick={(e) => e.stopPropagation()}
          className="card w-full max-w-md space-y-4"
        >
          <h2 className="text-lg font-extrabold text-brand-dark">
            Atur Paket & Fitur: {editingCompany.name}
          </h2>
          <p className="text-xs text-slate-500">
            Buka atau batasi fitur perusahaan sesuai paket langganan berbayar.
          </p>

          <div>
            <label className="label">Paket Langganan</label>
            <select
              className="input"
              value={plan}
              onChange={(e) => {
                const val = e.target.value as 'free' | 'pro' | 'enterprise';
                setPlan(val);
                if (val === 'free') setMaxJobs(3);
                if (val === 'pro') setMaxJobs(20);
                if (val === 'enterprise') setMaxJobs(999);
              }}
            >
              <option value="free">FREE (Umum / Dasar)</option>
              <option value="pro">PRO (Berbayar Menengah)</option>
              <option value="enterprise">ENTERPRISE (Unlimited)</option>
            </select>
          </div>

          <div>
            <label className="label">Batas Maksimal Lowongan Aktif</label>
            <input
              type="number"
              className="input"
              min={0}
              value={maxJobs}
              onChange={(e) => setMaxJobs(Number(e.target.value))}
              required
            />
          </div>

          <div className="space-y-2 pt-1 text-sm">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={canViewCv}
                onChange={(e) => setCanViewCv(e.target.checked)}
              />
              <span>Izinkan Akses Unduh CV Kandidat</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
              />
              <span>Setujui & Verifikasi Perusahaan (Centang Hijau)</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              className="btn-outline"
              onClick={() => setEditingCompany(null)}
            >
              Batal
            </button>
            <button type="submit" className="btn">
              Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>,
      document.body
    );
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-white p-12 text-center text-sm text-slate-500">
        Memuat portal admin...
      </div>
    );
  }

  // LOGIN ADMIN
  if (!isAuthorized) {
    return (
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-white px-4 py-6">
        <div className="w-full max-w-sm rounded-2xl border border-slate-200/90 bg-white p-6 shadow-lg shadow-slate-200/40">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/images/Logo Jalur Tumbuh.jpeg"
              alt="Logo Jalurtumbuh"
              width={136}
              height={30}
              className="h-7 w-auto object-contain"
            />
            <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-brand-blue/20 bg-brand-light px-2.5 py-0.5 text-[11px] font-bold text-brand-blue">
              <ShieldCheck className="h-3 w-3" /> Portal Login Admin
            </span>
            <h1 className="mt-2 text-lg font-extrabold text-brand-dark">Masuk Dashboard Admin</h1>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              Kelola data perusahaan, paket fitur, dan pendaftar kandidat.
            </p>
          </div>

          {loginError && <div className="alert-error mt-3.5 text-xs">{loginError}</div>}

          <form onSubmit={handleAdminLogin} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Email Admin
              </label>
              <input
                type="email"
                className="input h-9 text-xs"
                placeholder="admin@jalurtumbuh.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Password
              </label>
              <input
                type="password"
                className="input h-9 text-xs"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button
              type="submit"
              className="btn mt-1 h-9 w-full text-xs font-bold shadow-xs"
              disabled={loginLoading}
            >
              <LogIn className="mr-1.5 h-3.5 w-3.5" />
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Panel Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // DASHBOARD ADMIN (2 MENU: PERUSAHAAN & KANDIDAT)
  return (
    <div className="min-h-[calc(100vh-140px)] bg-slate-50/50">
      <div className="flex w-full flex-col lg:flex-row lg:items-stretch">
        {renderConfirmDialog()}
        {detailCompany && renderCompanyDetailModal(detailCompany)}
        {detailCandidate && renderCandidateDetailModal(detailCandidate)}
        {renderEditCompanyModal()}

        {/* SIDEBAR MENU ADMIN */}
        <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:w-52 lg:border-b-0 lg:border-r">
          <div className="flex flex-col px-3 py-4 lg:sticky lg:top-5 lg:px-3.5 lg:py-5">
            <nav className="space-y-1.5">
              <p className="px-2 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Menu Admin
              </p>
              {[
                {
                  key: 'companies' as const,
                  label: 'Data Perusahaan',
                  Icon: Building2,
                },
                {
                  key: 'candidates' as const,
                  label: 'Data Kandidat',
                  Icon: Users,
                },
              ].map(({ key, label, Icon }) => {
                const active = activeMenu === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => switchMenu(key)}
                    className={`group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
                      active
                        ? 'bg-brand-blue text-white shadow-sm shadow-brand-blue/25'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-brand-light group-hover:text-brand-blue'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 truncate text-xs font-bold leading-tight">
                      {label}
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* MAIN CONTENT */}
        <div className="min-w-0 flex-1 space-y-4 px-4 py-5 sm:px-5 lg:px-5">
          {/* HEADER CARD */}
          <div className="space-y-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-extrabold text-brand-dark">
                  {activeMenu === 'companies'
                    ? 'Manajemen Data Perusahaan & Persetujuan Akun'
                    : 'Manajemen User Kandidat & Riwayat Lamaran'}
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeMenu === 'companies'
                    ? 'Setujui pendaftaran perusahaan baru yang sudah verifikasi email, serta atur paket & kuota lowongan.'
                    : 'Lihat profil pendaftar kandidat beserta perusahaan mana saja yang mereka lamar.'}
                </p>
              </div>

              {activeMenu === 'companies' && (
                <div className="relative w-full shrink-0 sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-xs outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-blue-100"
                    placeholder="Cari perusahaan / NPWP / NIB..."
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* FILTER TAB STATUS */}
            {activeMenu === 'companies' ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-500">Filter Status:</span>
                {[
                  { label: 'Semua Perusahaan', value: '' as const },
                  { label: 'Menunggu Persetujuan', value: '0' as const },
                  { label: 'Sudah Disetujui', value: '1' as const },
                ].map((tab) => {
                  const active = verifiedFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => setVerifiedFilter(tab.value)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'border-brand-blue bg-brand-blue text-white shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-blue hover:text-brand-blue'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-slate-500">Status Akun:</span>
                  {[
                    { label: 'Semua Kandidat', value: '' as const },
                    { label: 'Akun Aktif', value: '1' as const },
                    { label: 'Akun Nonaktif', value: '0' as const },
                  ].map((tab) => {
                    const active = candidateActiveFilter === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setCandidateActiveFilter(tab.value)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? 'border-brand-blue bg-brand-blue text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-blue hover:text-brand-blue'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-xs text-slate-500">
                  Menampilkan <strong className="text-slate-800">{filteredCandidates.length}</strong> kandidat
                </span>
              </div>
            )}
          </div>

          {msg && <div className="alert-ok">{msg}</div>}
          {error && <div className="alert-error">{error}</div>}

          {/* KONTEN UTAMA: MENU PERUSAHAAN VS MENU KANDIDAT */}
          {activeMenu === 'companies' ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
              <table className="w-full table-fixed border-collapse [&_.td]:px-3 [&_.th]:px-3">
                <colgroup>
                  <col className="w-[27%]" />
                  <col className="w-[23%]" />
                  <col className="w-[18%]" />
                  <col className="w-[13%]" />
                  <col className="w-[19%]" />
                </colgroup>
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="th whitespace-normal leading-snug">Perusahaan & Legalitas</th>
                    <th className="th whitespace-normal leading-snug">Status Akun & PIC</th>
                    <th className="th whitespace-normal leading-snug">Paket & Kuota Fitur</th>
                    <th className="th whitespace-normal leading-snug">Lowongan</th>
                    <th className="th whitespace-normal text-right leading-snug">Aksi & CRUD</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {loadingData ? (
                    <tr>
                      <td colSpan={5} className="td py-10 text-center text-slate-500">
                        Memuat data perusahaan...
                      </td>
                    </tr>
                  ) : companies.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="td py-10 text-center text-slate-500">
                        Belum ada data perusahaan pada filter ini.
                      </td>
                    </tr>
                  ) : (
                    companies.map((c) => {
                      const picEmailVerified = Number((c as any).pic_email_verified ?? 1) === 1;
                      const isPending = c.is_verified !== 1;

                      return (
                        <tr
                          key={c.id}
                          className={
                            isPending
                              ? 'bg-amber-50/90 shadow-[inset_4px_0_0_0_#f59e0b] transition hover:bg-amber-100/70'
                              : 'transition hover:bg-slate-50/80'
                          }
                        >
                          <td className="td align-top break-words">
                            <div className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailCompany(c)}
                                className="text-left font-bold text-slate-900 hover:text-brand-blue hover:underline"
                              >
                                {c.name}
                              </button>
                              {c.is_verified === 1 && (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                              )}
                            </div>
                            <p className="mt-1 text-xs text-slate-600">NPWP: {formatNpwpDisplay(c.npwp)}</p>
                            <p className="mt-0.5 text-xs text-slate-600">NIB: {c.nib || '-'}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {joinRegion([c.regency_name, c.province_name]) || 'Lokasi belum diisi'}
                            </p>
                          </td>

                          <td className="td align-top break-words text-xs">
                            {c.is_verified === 1 ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                                <CheckCircle2 className="h-3 w-3 shrink-0" /> Disetujui
                              </span>
                            ) : (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-900">
                                  <Clock className="h-3 w-3 shrink-0 text-amber-700" /> Menunggu Persetujuan
                                </span>
                                <p
                                  className={`text-[11px] font-semibold ${
                                    picEmailVerified ? 'text-emerald-700' : 'text-rose-600'
                                  }`}
                                >
                                  {picEmailVerified ? '✓ Email PIC Terverifikasi' : '✕ Email PIC Belum Verif'}
                                </p>
                              </div>
                            )}
                            <p className="mt-1 break-all text-[11px] text-slate-600">
                              PIC: {c.pic_emails || '-'}
                            </p>
                          </td>

                          <td className="td align-top break-words">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold uppercase ${planBadge[c.subscription_plan]}`}
                            >
                              {c.subscription_plan}
                            </span>
                            <p className="mt-1.5 text-xs text-slate-600">
                              Maks Lowongan: <strong>{c.max_active_jobs}</strong>
                            </p>
                          </td>

                          <td className="td align-top break-words text-xs font-semibold text-slate-700">
                            {c.active_recruitments ?? 0} Aktif / {c.total_recruitments ?? 0} Total
                          </td>

                          <td className="td align-top text-right">
                            <div className="flex flex-col items-end gap-1.5">
                              <div className="flex flex-wrap items-center justify-end gap-1">
                                {isPending && (
                                  <button
                                    type="button"
                                    disabled={approvingId === c.id || !picEmailVerified}
                                    onClick={() => handleToggleCompanyVerify(c, true)}
                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    title={
                                      picEmailVerified
                                        ? 'Setujui pendaftaran perusahaan ini'
                                        : 'Menunggu PIC memverifikasi email terlebih dahulu'
                                    }
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                                    {approvingId === c.id ? '...' : 'Setujui'}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => setDetailCompany(c)}
                                  className="btn inline-flex items-center px-2 py-1 text-[11px]"
                                  title="Lihat Detail Profil & Legalitas Perusahaan"
                                >
                                  <Eye className="mr-1 h-3.5 w-3.5 shrink-0" /> Detail
                                </button>
                              </div>

                              <div className="flex flex-wrap items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openCompanyFeatureModal(c)}
                                  className="btn-outline inline-flex items-center px-2 py-1 text-[11px]"
                                  title="Atur Paket & Fitur"
                                >
                                  <Sliders className="mr-1 h-3 w-3 shrink-0" /> Paket
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteCompany(c)}
                                  className="btn-danger px-2 py-1"
                                  title="Hapus Perusahaan"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            /* MENU KANDIDAT: FILTER DI KIRI + TABEL CLEAN DI KANAN */
            <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
              {/* SIDEBAR FILTER KANDIDAT DI KIRI */}
              <aside className="w-full shrink-0 xl:sticky xl:top-5 xl:w-60">
                <div className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-brand-blue" />
                      Filter Kandidat
                    </span>
                    {hasCandidateFilters && (
                      <button
                        type="button"
                        onClick={resetCandidateFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    )}
                  </div>

                  {/* Input Pencarian */}
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                      Kata Kunci
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        placeholder="Nama, email, kampus..."
                        className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-800 outline-none transition focus:border-brand-blue focus:bg-white focus:ring-2 focus:ring-blue-100"
                      />
                    </div>
                  </div>

                  {/* Pengalaman Kerja (di atas) */}
                  <SidebarMultiSelect
                    label="Pengalaman Kerja"
                    placeholder="Semua Pengalaman"
                    options={EXPERIENCE_OPTIONS}
                    selected={selectedExpRanges}
                    onChange={setSelectedExpRanges}
                  />

                  {/* Pendidikan Terakhir (di bawah pengalaman) */}
                  <SidebarMultiSelect
                    label="Pendidikan Terakhir"
                    placeholder="Semua Pendidikan"
                    options={EDUCATION_OPTIONS}
                    selected={selectedEducations}
                    onChange={setSelectedEducations}
                  />

                  {/* Domisili Provinsi */}
                  <SidebarMultiSelect
                    label="Domisili (Provinsi)"
                    placeholder="Semua Provinsi"
                    options={provinces}
                    selected={selectedProvinces}
                    onChange={setSelectedProvinces}
                    searchable
                  />

                  {/* Chip Filter Aktif */}
                  {activeCandidateChips.length > 0 && (
                    <div className="border-t border-slate-100 pt-3">
                      <p className="mb-2 text-[11px] font-semibold text-slate-500">
                        Filter Aktif ({activeCandidateChips.length})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeCandidateChips.map((chip) => (
                          <span
                            key={chip.key}
                            className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-blue"
                          >
                            {chip.label}
                            <button
                              type="button"
                              onClick={chip.onRemove}
                              className="rounded-full p-0.5 hover:bg-blue-200/70"
                              title="Hapus filter ini"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </aside>

              {/* TABEL KANDIDAT DI KANAN */}
              <div className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
                <table className="w-full table-fixed border-collapse [&_.td]:px-3.5 [&_.td]:py-3.5 [&_.th]:px-3.5">
                  <colgroup>
                    <col className="w-[28%]" />
                    <col className="w-[29%]" />
                    <col className="w-[28%]" />
                    <col className="w-[15%]" />
                  </colgroup>
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="th whitespace-normal leading-snug">Kandidat & Kontak</th>
                      <th className="th whitespace-normal leading-snug">
                        Status, Pengalaman & Pendidikan
                      </th>
                      <th className="th whitespace-normal leading-snug">Riwayat Lamaran</th>
                      <th className="th whitespace-normal text-right leading-snug">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {loadingData ? (
                      <tr>
                        <td colSpan={4} className="td py-10 text-center text-slate-500">
                          Memuat data kandidat...
                        </td>
                      </tr>
                    ) : filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="td py-10 text-center text-slate-500">
                          Tidak ada data kandidat yang cocok dengan filter.
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((cand) => {
                        const isInactive = cand.is_active !== 1;
                        const appCount = cand.applications?.length ?? 0;
                        const photoSrc = getCandidatePhoto(cand);
                        const expMonths = calcExperienceMonths(cand.experiences);
                        const latestExp = cand.experiences?.[0];

                        return (
                          <tr
                            key={cand.id}
                            className={
                              isInactive
                                ? 'bg-rose-50/40 shadow-[inset_4px_0_0_0_#fb7185] transition hover:bg-rose-50/70'
                                : 'transition hover:bg-slate-50/70'
                            }
                          >
                            {/* KOLOM 1: KANDIDAT & KONTAK */}
                            <td className="td align-top">
                              <div className="flex items-start gap-2.5">
                                <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                                  {photoSrc ? (
                                    <img
                                      src={photoSrc}
                                      alt={cand.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full w-full items-center justify-center">
                                      <User className="h-4 w-4 text-slate-400" />
                                    </div>
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCandidateDetail(cand)}
                                    className="block text-left text-xs font-bold leading-snug text-slate-900 hover:text-brand-blue hover:underline"
                                  >
                                    {cand.name}
                                  </button>
                                  {cand.headline && (
                                    <p className="truncate text-[11px] font-semibold text-brand-blue">
                                      {cand.headline}
                                    </p>
                                  )}
                                  <p
                                    title={cand.email}
                                    className="truncate text-[11px] text-slate-600"
                                  >
                                    {cand.email}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {cand.phone || 'No HP -'} ·{' '}
                                    {titleCaseRegion(cand.province_name) || 'Domisili -'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* KOLOM 2: STATUS, PENGALAMAN (DI ATAS) & PENDIDIKAN (DI BAWAH) */}
                            <td className="td align-top text-xs">
                              <div>
                                {cand.is_active === 1 ? (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                    <CheckCircle2 className="h-3 w-3 shrink-0" /> Aktif
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                                    <XCircle className="h-3 w-3 shrink-0" /> Nonaktif
                                  </span>
                                )}
                              </div>

                              {/* Pengalaman (di atas) */}
                              <div className="mt-2.5">
                                <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-blue">
                                  <Briefcase className="h-3 w-3 shrink-0" />
                                  {formatExperienceDuration(expMonths)}
                                </p>
                                {latestExp && (
                                  <p className="mt-0.5 text-[11px] text-slate-600">
                                    {latestExp.job_title} · {latestExp.company_name}
                                  </p>
                                )}
                              </div>

                              {/* Pendidikan (di bawah) */}
                              <div className="mt-2 border-t border-slate-100 pt-2">
                                <p className="text-[11px] font-semibold text-slate-800">
                                  {cand.education_level || 'Pendidikan -'}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {cand.institution || 'Institusi belum diisi'}
                                </p>
                              </div>
                            </td>

                            {/* KOLOM 3: RIWAYAT LAMARAN (NAMA PERUSAHAAN LENGKAP) */}
                            <td className="td align-top text-xs">
                              {appCount > 0 ? (
                                <div className="space-y-1.5">
                                  <span className="inline-block rounded-md bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-blue">
                                    {appCount} Lamaran
                                  </span>
                                  <div className="space-y-1.5">
                                    {cand.applications.slice(0, 2).map((app) => (
                                      <div
                                        key={app.id}
                                        className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-2.5 py-2 text-[11px]"
                                      >
                                        <p className="break-words font-bold leading-snug text-slate-800">
                                          {app.company_name}
                                        </p>
                                        <div className="mt-1 flex flex-wrap items-center justify-between gap-1.5">
                                          <span className="text-[10px] text-slate-500">
                                            {app.job_title}
                                          </span>
                                          <StatusBadge status={app.status} />
                                        </div>
                                      </div>
                                    ))}
                                    {appCount > 2 && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCandidateDetail(cand)}
                                        className="text-[11px] font-semibold text-brand-blue hover:underline"
                                      >
                                        +{appCount - 2} lamaran lainnya...
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-xs text-slate-400">Belum melamar</span>
                              )}
                            </td>

                            {/* KOLOM 4: AKSI RAPI & PROPORSIONAL */}
                            <td className="td align-top text-right">
                              <div className="inline-flex flex-col items-stretch gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenCandidateDetail(cand)}
                                  className="btn inline-flex items-center justify-center px-2.5 py-1 text-[11px]"
                                  title="Lihat Detail Profil Kandidat"
                                >
                                  <Eye className="mr-1 h-3.5 w-3.5 shrink-0" /> Detail
                                </button>

                                {cand.cv_path && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openProtectedFile(cand.cv_path as string).catch((e) =>
                                        setError(errMsg(e))
                                      )
                                    }
                                    className="btn-outline inline-flex items-center justify-center px-2.5 py-1 text-[11px]"
                                    title="Buka File CV Kandidat"
                                  >
                                    <FileText className="mr-1 h-3 w-3 shrink-0" /> CV
                                  </button>
                                )}

                                <div className="flex items-center gap-1 pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleCandidateActive(cand)}
                                    className="btn-outline flex-1 px-2 py-1 text-[11px]"
                                    title={
                                      cand.is_active
                                        ? 'Nonaktifkan akun kandidat ini'
                                        : 'Aktifkan kembali akun kandidat ini'
                                    }
                                  >
                                    {cand.is_active ? 'Nonaktif' : 'Aktifkan'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteCandidate(cand)}
                                    className="btn-danger shrink-0 px-2 py-1"
                                    title="Hapus Kandidat"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <Pagination meta={meta} onPage={(p) => loadData(p)} />
        </div>
      </div>
    </div>
  );
}