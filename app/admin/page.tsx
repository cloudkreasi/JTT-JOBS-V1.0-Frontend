'use client';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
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
  Search,
  ShieldCheck,
  Sliders,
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

interface CandidateAdminRow {
  id: number;
  name: string;
  email: string;
  is_active: number;
  created_at: string;
  photo_path?: string | null;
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
  province_name: string | null;
  regency_name?: string | null;
  district_name?: string | null;
  village_name?: string | null;
  experiences?: CandidateExperience[];
  applications: {
    id: number;
    status: string;
    applied_at: string;
    job_title: string;
    company_id: number;
    company_name: string;
  }[];
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  variant: 'approve' | 'warning' | 'danger';
  onConfirm: () => Promise<void>;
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
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [approvingId, setApprovingId] = useState<number | null>(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Custom confirmation dialog (pengganti window.confirm)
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
          const res = await api<{ data: CandidateAdminRow[]; meta: Meta }>(
            '/admin/candidates' + qs({ q: q || undefined, page, limit: 10 })
          );
          setCandidates(res.data);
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

  // SETUJUI / BATALKAN VERIFIKASI PERUSAHAAN DENGAN MODAL KUSTOM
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

  const filteredCandidates = candidates.filter((cand) => {
    if (candidateActiveFilter === '1') return cand.is_active === 1;
    if (candidateActiveFilter === '0') return cand.is_active !== 1;
    return true;
  });

  // RENDER MODAL KONFIRMASI KUSTOM (PENGGANTI BROWSER CONFIRM)
  const renderConfirmDialog = () => {
    if (!confirmDialog) return null;
    const isApprove = confirmDialog.variant === 'approve';
    const isDanger = confirmDialog.variant === 'danger';

    return (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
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
      </div>
    );
  };

  // RENDER MODAL DETAIL PROFIL & LEGALITAS PERUSAHAAN
  const renderCompanyDetailModal = (c: Company) => {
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

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => setDetailCompany(null)}
      >
        <div
          className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* MODAL HEADER */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5">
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

          {/* BANNER STATUS PERSETUJUAN JIKA MASIH PENDING */}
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

          {/* QUICK ACTION & STATUS PAKET BAR */}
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

          {/* MODAL BODY */}
          <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {/* 1. IDENTITAS & INFORMASI UMUM PERUSAHAAN */}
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

            {/* 2. LEGALITAS PERUSAHAAN (NPWP & NIB + FILE DOKUMEN) */}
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

            {/* 3. LOKASI KANTOR & AKUN PIC */}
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

          {/* MODAL FOOTER */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button type="button" onClick={() => setDetailCompany(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>
    );
  };

  // RENDER MODAL DETAIL PROFIL KANDIDAT
  const renderCandidateDetailModal = (cand: CandidateAdminRow) => {
    const raw = cand as any;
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

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        onClick={() => setDetailCandidate(null)}
      >
        <div
          className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* MODAL HEADER */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-brand-blue/20 bg-white">
                {cand.photo_path ? (
                  <img
                    src={resolveFileUrl(cand.photo_path)}
                    alt={cand.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-7 w-7 text-slate-400" />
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
                <p className="mt-1 text-[11px] text-slate-500">
                  Terdaftar pada {dateID(cand.created_at)}
                </p>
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

          {/* QUICK ACTION BAR */}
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

          {/* MODAL BODY */}
          <div className="space-y-6 overflow-y-auto px-6 py-5 text-xs">
            {/* 1. BIODATA & RINGKASAN DIRI */}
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

            {/* 2. RIWAYAT PENDIDIKAN */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <GraduationCap className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">2. Riwayat Pendidikan</h3>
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

            {/* 3. RIWAYAT PENGALAMAN KERJA */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Briefcase className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">
                  3. Riwayat Pengalaman Kerja ({cand.experiences?.length ?? 0})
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

            {/* 4. KEAHLIAN / SKILLS */}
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

            {/* 5. SERTIFIKASI & PELATIHAN */}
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

            {/* 6. PORTFOLIO */}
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

            {/* 7. MEDIA SOSIAL */}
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

            {/* 8. RIWAYAT LAMARAN KE PERUSAHAAN */}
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
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                    >
                      <div>
                        <p className="font-bold text-slate-800">{app.company_name}</p>
                        <p className="text-slate-600">
                          {app.job_title} · {dateID(app.applied_at)}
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

          {/* MODAL FOOTER */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button type="button" onClick={() => setDetailCandidate(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>
    );
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-white p-12 text-center text-sm text-slate-500">
        Memuat portal admin...
      </div>
    );
  }

  // LANGSUNG TAMPILKAN LOGIN ADMIN JIKA BELUM LOGIN
  if (!isAuthorized) {
    return (
      <div className="flex min-h-[calc(100vh-140px)] items-center justify-center bg-white px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 shadow-xl shadow-slate-200/50">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/images/Logo Jalur Tumbuh.jpeg"
              alt="Logo Jalurtumbuh"
              width={160}
              height={36}
              className="h-9 w-auto object-contain"
            />
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-brand-blue/20 bg-brand-light px-3 py-1 text-xs font-bold text-brand-blue">
              <ShieldCheck className="h-3.5 w-3.5" /> Portal Login Admin
            </span>
            <h1 className="mt-2.5 text-xl font-extrabold text-brand-dark">Masuk Dashboard Admin</h1>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Kelola data perusahaan, paket fitur berbayar, dan pendaftar kandidat.
            </p>
          </div>

          {loginError && <div className="alert-error mt-5">{loginError}</div>}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="label">Email Admin</label>
              <input
                type="email"
                className="input"
                placeholder="admin@jalurtumbuh.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn w-full py-2.5 shadow-sm" disabled={loginLoading}>
              <LogIn className="mr-2 h-4 w-4" />
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Panel Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // DASHBOARD ADMIN (2 MENU: PERUSAHAAN & KANDIDAT)
  return (
    <div className="min-h-[calc(100vh-140px)] bg-white">
      <div className="flex w-full flex-col lg:flex-row lg:items-stretch">
        {/* MODAL KONFIRMASI KUSTOM & DETAIL */}
        {renderConfirmDialog()}
        {detailCompany && renderCompanyDetailModal(detailCompany)}
        {detailCandidate && renderCandidateDetailModal(detailCandidate)}

        {/* SIDEBAR 2 MENU ADMIN (RAMPING & SEJAJAR DENGAN KONTEN) */}
        <aside className="w-full shrink-0 border-b border-slate-200 bg-gradient-to-b from-brand-light/60 via-white to-white lg:w-52 lg:border-b-0 lg:border-r">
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
                        : 'text-slate-600 hover:bg-white hover:shadow-2xs'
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
        <div className="min-w-0 flex-1 space-y-5 px-4 py-5 sm:px-6 lg:px-6">
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-xl font-extrabold text-brand-dark">
                  {activeMenu === 'companies'
                    ? 'Manajemen Data Perusahaan & Persetujuan Akun'
                    : 'Manajemen User Kandidat & Riwayat Lamaran'}
                </h1>
                <p className="text-xs text-slate-500">
                  {activeMenu === 'companies'
                    ? 'Setujui pendaftaran perusahaan baru yang sudah verifikasi email, serta atur paket & kuota lowongan.'
                    : 'Lihat profil pendaftar kandidat beserta perusahaan mana saja yang mereka lamar.'}
                </p>
              </div>

              <div className="relative w-full shrink-0 sm:w-72">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  className="input pl-9 text-xs"
                  placeholder={
                    activeMenu === 'companies'
                      ? 'Cari perusahaan / NPWP / NIB...'
                      : 'Cari nama / email / skill kandidat...'
                  }
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
              </div>
            </div>

            {/* FILTER STATUS PERSETUJUAN KHUSUS MENU PERUSAHAAN */}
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
              /* FILTER STATUS AKUN KHUSUS MENU KANDIDAT */
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <span className="text-xs font-semibold text-slate-500">Filter Status:</span>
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
            )}
          </div>

          {msg && <div className="alert-ok">{msg}</div>}
          {error && <div className="alert-error">{error}</div>}

          {/* TABEL DATA (PROPORSIONAL & TIDAK MELUBER) */}
          <div className="card overflow-hidden p-0">
            <div className="overflow-x-auto">
              {activeMenu === 'companies' ? (
                <table className="w-full min-w-[820px] border-collapse [&_.td]:px-3 [&_.th]:px-3">
                  <colgroup>
                    <col className="w-[28%]" />
                    <col className="w-[22%]" />
                    <col className="w-[19%]" />
                    <col className="w-[12%]" />
                    <col className="w-[19%]" />
                  </colgroup>
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="th">Perusahaan & Legalitas</th>
                      <th className="th">Status Akun & PIC</th>
                      <th className="th">Paket & Kuota Fitur</th>
                      <th className="th">Lowongan</th>
                      <th className="th text-right">Aksi & CRUD</th>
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
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setDetailCompany(c)}
                                  className="text-left font-bold text-slate-900 hover:text-brand-blue hover:underline"
                                >
                                  {c.name}
                                </button>
                                {c.is_verified === 1 && (
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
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
                                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Disetujui
                                </span>
                              ) : (
                                <div className="space-y-1">
                                  <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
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

                            <td className="td align-top">
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${planBadge[c.subscription_plan]}`}
                              >
                                {c.subscription_plan}
                              </span>
                              <p className="mt-1.5 text-xs text-slate-600">
                                Maks Lowongan: <strong>{c.max_active_jobs}</strong>
                              </p>
                            </td>

                            <td className="td align-top whitespace-nowrap text-xs font-semibold text-slate-700">
                              {c.active_recruitments ?? 0} Aktif / {c.total_recruitments ?? 0} Total
                            </td>

                            <td className="td align-top text-right">
                              <div className="flex flex-col items-end gap-1.5">
                                <div className="flex items-center justify-end gap-1.5">
                                  {isPending && (
                                    <button
                                      type="button"
                                      disabled={approvingId === c.id || !picEmailVerified}
                                      onClick={() => handleToggleCompanyVerify(c, true)}
                                      className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                                      title={
                                        picEmailVerified
                                          ? 'Setujui pendaftaran perusahaan ini'
                                          : 'Menunggu PIC memverifikasi email terlebih dahulu'
                                      }
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      {approvingId === c.id ? '...' : 'Setujui'}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => setDetailCompany(c)}
                                    className="btn inline-flex items-center whitespace-nowrap px-2.5 py-1.5 text-xs"
                                    title="Lihat Detail Profil & Legalitas Perusahaan"
                                  >
                                    <Eye className="mr-1 h-3.5 w-3.5" /> Detail
                                  </button>
                                </div>

                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openCompanyFeatureModal(c)}
                                    className="btn-outline inline-flex items-center whitespace-nowrap px-2.5 py-1 text-[11px]"
                                    title="Atur Paket & Fitur"
                                  >
                                    <Sliders className="mr-1 h-3 w-3" /> Atur Paket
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
              ) : (
                <table className="w-full min-w-[820px] border-collapse [&_.td]:px-3 [&_.th]:px-3">
                  <colgroup>
                    <col className="w-[28%]" />
                    <col className="w-[22%]" />
                    <col className="w-[19%]" />
                    <col className="w-[12%]" />
                    <col className="w-[19%]" />
                  </colgroup>
                  <thead className="border-b border-slate-200 bg-slate-50">
                    <tr>
                      <th className="th">Kandidat & Kontak</th>
                      <th className="th">Status & Pendidikan</th>
                      <th className="th">Riwayat Lamaran</th>
                      <th className="th">Terdaftar</th>
                      <th className="th text-right">Aksi & CRUD</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/80">
                    {loadingData ? (
                      <tr>
                        <td colSpan={5} className="td py-10 text-center text-slate-500">
                          Memuat data kandidat...
                        </td>
                      </tr>
                    ) : filteredCandidates.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="td py-10 text-center text-slate-500">
                          Belum ada data kandidat pada filter ini.
                        </td>
                      </tr>
                    ) : (
                      filteredCandidates.map((cand) => {
                        const isInactive = cand.is_active !== 1;
                        const appCount = cand.applications?.length ?? 0;

                        return (
                          <tr
                            key={cand.id}
                            className={
                              isInactive
                                ? 'bg-rose-50/40 shadow-[inset_4px_0_0_0_#fb7185] transition hover:bg-rose-50/70'
                                : 'transition hover:bg-slate-50/80'
                            }
                          >
                            {/* KOLOM 1: KANDIDAT & KONTAK */}
                            <td className="td align-top break-words">
                              <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                                  {cand.photo_path ? (
                                    <img
                                      src={resolveFileUrl(cand.photo_path)}
                                      alt={cand.name}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <User className="h-4 w-4 text-slate-400" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <button
                                    type="button"
                                    onClick={() => setDetailCandidate(cand)}
                                    className="text-left font-bold text-slate-900 hover:text-brand-blue hover:underline"
                                  >
                                    {cand.name}
                                  </button>
                                  {cand.headline && (
                                    <p className="truncate text-[11px] font-semibold text-brand-blue">
                                      {cand.headline}
                                    </p>
                                  )}
                                  <p className="mt-0.5 break-all text-xs text-slate-600">
                                    {cand.email} · {cand.phone || 'No HP -'}
                                  </p>
                                  <p className="mt-0.5 text-[11px] text-slate-500">
                                    {titleCaseRegion(cand.province_name) || 'Domisili belum diisi'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* KOLOM 2: STATUS & PENDIDIKAN */}
                            <td className="td align-top break-words text-xs">
                              {cand.is_active === 1 ? (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3 shrink-0" /> Aktif
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                                  <XCircle className="h-3 w-3 shrink-0" /> Nonaktif
                                </span>
                              )}
                              <p className="mt-1.5 font-semibold text-slate-700">
                                {cand.education_level || 'Pendidikan -'}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {cand.institution || 'Institusi belum diisi'}
                              </p>
                            </td>

                            {/* KOLOM 3: RIWAYAT LAMARAN */}
                            <td className="td align-top text-xs">
                              {appCount > 0 ? (
                                <div className="space-y-1.5">
                                  <span className="inline-block rounded-md bg-brand-light px-2 py-0.5 text-[11px] font-bold text-brand-blue">
                                    {appCount} Lamaran
                                  </span>
                                  <div className="space-y-1">
                                    {cand.applications.slice(0, 2).map((app) => (
                                      <div
                                        key={app.id}
                                        className="flex items-center justify-between gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-1 text-[11px]"
                                      >
                                        <span className="truncate font-semibold text-slate-700">
                                          {app.company_name}
                                        </span>
                                        <StatusBadge status={app.status} />
                                      </div>
                                    ))}
                                    {appCount > 2 && (
                                      <button
                                        type="button"
                                        onClick={() => setDetailCandidate(cand)}
                                        className="text-[11px] font-semibold text-brand-blue hover:underline"
                                      >
                                        +{appCount - 2} lamaran lainnya...
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400">Belum melamar</span>
                              )}
                            </td>

                            {/* KOLOM 4: TANGGAL TERDAFTAR */}
                            <td className="td align-top whitespace-nowrap text-xs font-semibold text-slate-700">
                              {dateID(cand.created_at)}
                            </td>

                            {/* KOLOM 5: AKSI & CRUD */}
                            <td className="td align-top text-right">
                              <div className="flex flex-col items-end gap-1.5">
                                <div className="flex items-center justify-end gap-1.5">
                                  {cand.cv_path && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        openProtectedFile(cand.cv_path as string).catch((e) =>
                                          setError(errMsg(e))
                                        )
                                      }
                                      className="btn-outline inline-flex items-center whitespace-nowrap px-2.5 py-1.5 text-xs"
                                      title="Buka File CV Kandidat"
                                    >
                                      <FileText className="mr-1 h-3.5 w-3.5" /> CV
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setDetailCandidate(cand)}
                                    className="btn inline-flex items-center whitespace-nowrap px-2.5 py-1.5 text-xs"
                                    title="Lihat Detail Profil Kandidat"
                                  >
                                    <Eye className="mr-1 h-3.5 w-3.5" /> Detail
                                  </button>
                                </div>

                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => toggleCandidateActive(cand)}
                                    className="btn-outline inline-flex items-center whitespace-nowrap px-2.5 py-1 text-[11px]"
                                    title={
                                      cand.is_active
                                        ? 'Nonaktifkan akun kandidat ini'
                                        : 'Aktifkan kembali akun kandidat ini'
                                    }
                                  >
                                    {cand.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteCandidate(cand)}
                                    className="btn-danger px-2 py-1"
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
              )}
            </div>
          </div>

          <Pagination meta={meta} onPage={(p) => loadData(p)} />
        </div>

        {/* MODAL ATUR PAKET & BATASAN FITUR PERUSAHAAN */}
        {editingCompany && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <form onSubmit={saveCompanyFeatures} className="card w-full max-w-md space-y-4">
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
          </div>
        )}
      </div>
    </div>
  );
}