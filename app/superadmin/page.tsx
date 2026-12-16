'use client';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import {
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Crown,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  LogIn,
  Mail,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { api, errMsg, FILE_BASE, openProtectedFile, qs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateID, joinRegion, planBadge, roleLabel, titleCaseRegion } from '@/lib/format';
import { CandidateExperience, Company, ManagedUser, Meta, Role, Stats } from '@/lib/types';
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

export default function SuperAdminPortalPage() {
  const { user, loading: authLoading, login } = useAuth();

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Dashboard state
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [q, setQ] = useState('');
  const [loadingData, setLoadingData] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  // Modal Tambah User Baru
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('admin');
  const [creating, setCreating] = useState(false);

  // Modal Detail Kandidat & Perusahaan
  const [detailCandidate, setDetailCandidate] = useState<CandidateAdminRow | null>(null);
  const [detailCompany, setDetailCompany] = useState<Company | null>(null);
  const [detailCompanyList, setDetailCompanyList] = useState<Company[]>([]);
  const [loadingDetailId, setLoadingDetailId] = useState<number | null>(null);

  const isAuthorized = !!user && user.role === 'super_admin';

  const loadAll = useCallback(
    async (page = 1) => {
      if (!isAuthorized) return;
      setLoadingData(true);
      setError('');
      try {
        const [sRes, uRes] = await Promise.all([
          api<{ data: Stats }>('/superadmin/stats'),
          api<{ data: ManagedUser[]; meta: Meta }>(
            '/superadmin/users' +
              qs({
                role: roleFilter || undefined,
                q: q || undefined,
                page,
                limit: 10,
              })
          ),
        ]);
        setStats(sRes.data);
        setUsers(uRes.data);
        setMeta(uRes.meta);
      } catch (e) {
        setError(errMsg(e));
      } finally {
        setLoadingData(false);
      }
    },
    [isAuthorized, roleFilter, q]
  );

  useEffect(() => {
    if (isAuthorized) loadAll(1);
  }, [isAuthorized, loadAll]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError('');
    try {
      await login(email, password, 'super_admin');
    } catch (e) {
      setLoginError(errMsg(e));
    } finally {
      setLoginLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setError('');
    setMsg('');
    try {
      await api('/superadmin/users', {
        method: 'POST',
        body: {
          name: newName,
          email: newEmail,
          password: newPassword,
          role: newRole,
        },
      });
      setNewName('');
      setNewEmail('');
      setNewPassword('');
      setShowCreateModal(false);
      setMsg(`User baru (${roleLabel[newRole]}) berhasil dibuat!`);
      loadAll(1);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setCreating(false);
    }
  };

  const toggleActive = async (u: ManagedUser) => {
    try {
      const nextActive = u.is_active !== 1;
      await api(`/superadmin/users/${u.id}`, {
        method: 'PATCH',
        body: { isActive: nextActive },
      });
      setDetailCandidate((prev) =>
        prev && prev.id === u.id ? { ...prev, is_active: nextActive ? 1 : 0 } : prev
      );
      loadAll(meta?.page ?? 1);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const deleteUser = async (id: number) => {
    if (!confirm('Hapus akun user ini?')) return;
    try {
      await api(`/superadmin/users/${id}`, { method: 'DELETE' });
      setMsg('User berhasil dihapus.');
      if (detailCandidate?.id === id) setDetailCandidate(null);
      loadAll(meta?.page ?? 1);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  // BUKA DETAIL KANDIDAT
  const openCandidateDetail = async (u: ManagedUser) => {
    setLoadingDetailId(u.id);
    setError('');
    try {
      const res = await api<{ data: CandidateAdminRow[]; meta: Meta }>(
        '/admin/candidates' + qs({ q: u.email, page: 1, limit: 20 })
      );
      const found =
        res.data.find((c) => c.id === u.id || c.email.toLowerCase() === u.email.toLowerCase()) ||
        res.data[0];

      if (found) {
        setDetailCandidate(found);
      } else {
        setDetailCandidate({
          id: u.id,
          name: u.name,
          email: u.email,
          is_active: u.is_active,
          created_at: u.created_at,
          phone: null,
          headline: null,
          education_level: null,
          institution: null,
          major: null,
          skills: null,
          cv_path: null,
          province_name: null,
          applications: [],
        });
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoadingDetailId(null);
    }
  };

  // BUKA DETAIL PERUSAHAAN
  const openCompanyDetail = async (u: ManagedUser, targetCompanyId?: number) => {
    setLoadingDetailId(u.id);
    setError('');
    try {
      const memberships = u.companies ?? [];
      const targetId = targetCompanyId ?? memberships[0]?.companyId;
      const targetName =
        memberships.find((m) => m.companyId === targetId)?.companyName ||
        memberships[0]?.companyName;

      const res = await api<{ data: Company[]; meta: Meta }>(
        '/admin/companies' + qs({ q: targetName || undefined, page: 1, limit: 50 })
      );

      let allFetched = res.data;
      if (memberships.length > 1) {
        const allRes = await api<{ data: Company[]; meta: Meta }>(
          '/admin/companies' + qs({ page: 1, limit: 100 })
        ).catch(() => null);
        if (allRes?.data?.length) allFetched = allRes.data;
      }

      const linkedCompanies = memberships.length
        ? allFetched.filter((c) => memberships.some((m) => m.companyId === c.id))
        : [];

      const activeComp =
        (targetId ? allFetched.find((c) => c.id === targetId) : undefined) ||
        linkedCompanies[0] ||
        allFetched[0] ||
        null;

      if (!activeComp) {
        setError('Data profil perusahaan belum dilengkapi oleh akun ini.');
        return;
      }

      setDetailCompanyList(linkedCompanies.length > 0 ? linkedCompanies : [activeComp]);
      setDetailCompany(activeComp);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoadingDetailId(null);
    }
  };

  // RENDER MODAL TAMBAH USER BARU
  const renderCreateUserModal = () => (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={() => setShowCreateModal(false)}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-brand-blue" />
            <h2 className="text-base font-bold text-brand-dark">Tambah User Baru</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(false)}
            className="rounded-full p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleCreateUser} className="space-y-4 p-6">
          <div>
            <label className="label">Nama Lengkap *</label>
            <input
              className="input"
              placeholder="Contoh: Budi Santoso"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Email *</label>
            <input
              type="email"
              className="input"
              placeholder="nama@domain.com"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Password (min 8 karakter) *</label>
            <input
              type="password"
              className="input"
              placeholder="••••••••"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label">Role Akun *</label>
            <select
              className="input"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as Role)}
            >
              <option value="admin">Admin</option>
              <option value="company">Perusahaan</option>
              <option value="candidate">Kandidat</option>
              <option value="super_admin">Super Admin</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn-outline px-4 py-2 text-xs"
            >
              Batal
            </button>
            <button type="submit" className="btn px-4 py-2 text-xs" disabled={creating}>
              <Plus className="mr-1.5 h-4 w-4" />
              {creating ? 'Menyimpan...' : 'Simpan User'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // RENDER MODAL DETAIL PROFIL & LEGALITAS PERUSAHAAN
  const renderCompanyDetailModal = (c: Company) => {
    const raw = c as any;
    const logoSrc = resolveFileUrl(raw?.logo_path || raw?.logo_url || raw?.logo || '');
    const npwpDocUrl: string = raw?.npwp_path || '';
    const nibDocUrl: string = raw?.nib_path || '';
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        onClick={() => {
          setDetailCompany(null);
          setDetailCompanyList([]);
        }}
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
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                    </span>
                  ) : (
                    <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                      Belum Verifikasi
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
              onClick={() => {
                setDetailCompany(null);
                setDetailCompanyList([]);
              }}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              title="Tutup detail perusahaan"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* JIKA AKUN TERHUBUNG KE LEBIH DARI SATU PERUSAHAAN */}
          {detailCompanyList.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-2.5 text-xs">
              <span className="font-semibold text-slate-500">Perusahaan Terhubung:</span>
              {detailCompanyList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDetailCompany(item)}
                  className={`rounded-lg border px-2.5 py-1 font-semibold transition ${
                    item.id === c.id
                      ? 'border-brand-blue bg-brand-blue text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-brand-blue'
                  }`}
                >
                  {item.name}
                </button>
              ))}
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

            {waUrl && (
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WA Kantor
                </a>
              </div>
            )}
          </div>

          {/* MODAL BODY */}
          <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {/* 1. INFORMASI PROFIL PERUSAHAAN */}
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

            {/* 2. LEGALITAS PERUSAHAAN (NPWP & NIB) */}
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
                        href={buildEmailHref(picEmail, `Halo ${c.name} - Super Admin Jalurtumbuh Jobs`)}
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
            <button
              type="button"
              onClick={() => {
                setDetailCompany(null);
                setDetailCompanyList([]);
              }}
              className="btn text-xs"
            >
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
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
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
              onClick={() =>
                toggleActive({
                  id: cand.id,
                  name: cand.name,
                  email: cand.email,
                  role: 'candidate',
                  is_active: cand.is_active,
                  created_at: cand.created_at,
                  companies: [],
                })
              }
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
      <div className="flex min-h-[calc(100vh-160px)] items-center justify-center bg-white p-12 text-center text-sm text-slate-500">
        Memuat portal super admin...
      </div>
    );
  }

  // LOGIN SUPER ADMIN (COMPACT & PAS 1 LAYAR TANPA SCROLL)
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
            <span className="mt-3 inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
              <Crown className="h-3 w-3" /> Portal Login Super Admin
            </span>
            <h1 className="mt-2 text-lg font-extrabold text-brand-dark">Masuk Dashboard Super Admin</h1>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
              Kelola akun Admin, Perusahaan, Kandidat, dan pantau sistem.
            </p>
          </div>

          {loginError && <div className="alert-error mt-3.5 text-xs">{loginError}</div>}

          <form onSubmit={handleLogin} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                Email Super Admin
              </label>
              <input
                type="email"
                className="input h-9 text-xs"
                placeholder="superadmin@jalurtumbuh.id"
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
              {loginLoading ? 'Memverifikasi...' : 'Masuk ke Panel Super Admin'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // DASHBOARD SUPERADMIN
  return (
    <>
      {/* MODALS DI LUAR CONTAINER space-y AGAR TIDAK KENA MARGIN-TOP */}
      {showCreateModal && renderCreateUserModal()}
      {detailCandidate && renderCandidateDetailModal(detailCandidate)}
      {detailCompany && renderCompanyDetailModal(detailCompany)}

      <div className="min-h-[calc(100vh-140px)] bg-white">
        <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-10">
          {/* HEADER + TOMBOL TAMBAH USER */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold text-brand-dark sm:text-2xl">Dashboard Super Admin</h1>
              <p className="text-xs text-slate-500">
                Kelola seluruh akun user (Admin, Perusahaan, Kandidat) serta lihat detail profil perusahaan & kandidat.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn shadow-sm"
            >
              <Plus className="mr-1.5 h-4 w-4" /> Tambah User Baru
            </button>
          </div>

          {/* RINGKASAN STATISTIK COMPACT (5 KARTU) */}
          {stats && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Admin</span>
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                </div>
                <p className="mt-1 text-lg font-bold text-brand-dark">{stats.admins}</p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Perusahaan</span>
                  <Building2 className="h-4 w-4 text-brand-blue" />
                </div>
                <p className="mt-1 text-lg font-bold text-brand-blue">{stats.companies}</p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Kandidat</span>
                  <Users className="h-4 w-4 text-sky-600" />
                </div>
                <p className="mt-1 text-lg font-bold text-brand-dark">{stats.candidates}</p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Lowongan</span>
                  <Briefcase className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-1 text-lg font-bold text-emerald-600">{stats.open_recruitments}</p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white px-3.5 py-2.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500">Lamaran</span>
                  <FileSpreadsheet className="h-4 w-4 text-amber-600" />
                </div>
                <p className="mt-1 text-lg font-bold text-amber-600">{stats.applications}</p>
              </div>
            </div>
          )}

          {msg && <div className="alert-ok">{msg}</div>}
          {error && <div className="alert-error">{error}</div>}

          {/* DAFTAR SEMUA USER */}
          <div className="card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-brand-dark">Daftar Seluruh User Sistem</h2>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    className="input py-1.5 pl-9 text-xs"
                    placeholder="Cari nama / email..."
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
                <select
                  className="input w-auto py-1.5 text-xs"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                >
                  <option value="">Semua Role</option>
                  <option value="super_admin">Super Admin</option>
                  <option value="admin">Admin</option>
                  <option value="company">Perusahaan</option>
                  <option value="candidate">Kandidat</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="th">Nama & Email</th>
                    <th className="th">Role</th>
                    <th className="th">Perusahaan Terhubung</th>
                    <th className="th">Status</th>
                    <th className="th text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingData ? (
                    <tr>
                      <td colSpan={5} className="td py-8 text-center text-slate-500">
                        Memuat data user...
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const canViewDetail =
                        u.role === 'candidate' || (u.role === 'company' && (u.companies?.length ?? 0) > 0);
                      const isLoadingDetail = loadingDetailId === u.id;

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="td">
                            {canViewDetail ? (
                              <button
                                type="button"
                                onClick={() =>
                                  u.role === 'candidate' ? openCandidateDetail(u) : openCompanyDetail(u)
                                }
                                className="text-left font-bold text-slate-800 hover:text-brand-blue hover:underline"
                              >
                                {u.name}
                              </button>
                            ) : (
                              <p className="font-bold text-slate-800">{u.name}</p>
                            )}
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </td>
                          <td className="td">
                            <span className="rounded-lg bg-brand-light px-2.5 py-1 text-xs font-bold text-brand-blue">
                              {roleLabel[u.role] ?? u.role}
                            </span>
                          </td>
                          <td className="td text-xs">
                            {u.companies?.length ? (
                              <div className="flex flex-wrap gap-1">
                                {u.companies.map((c) => (
                                  <button
                                    key={c.companyId}
                                    type="button"
                                    onClick={() => openCompanyDetail(u, c.companyId)}
                                    className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 transition hover:bg-brand-light hover:text-brand-blue"
                                    title={`Lihat detail ${c.companyName}`}
                                  >
                                    <Building2 className="h-3 w-3" /> {c.companyName}
                                  </button>
                                ))}
                              </div>
                            ) : (
                              <span className="text-slate-400">-</span>
                            )}
                          </td>
                          <td className="td">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                u.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                              }`}
                            >
                              {u.is_active ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </td>
                          <td className="td text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              {canViewDetail && (
                                <button
                                  type="button"
                                  disabled={isLoadingDetail}
                                  onClick={() =>
                                    u.role === 'candidate' ? openCandidateDetail(u) : openCompanyDetail(u)
                                  }
                                  className="btn px-2.5 py-1 text-xs"
                                  title={
                                    u.role === 'candidate'
                                      ? 'Lihat Detail Profil Kandidat'
                                      : 'Lihat Detail Profil & Legalitas Perusahaan'
                                  }
                                >
                                  <Eye className="mr-1 h-3.5 w-3.5" />
                                  {isLoadingDetail ? 'Memuat...' : 'Detail'}
                                </button>
                              )}
                              {u.id !== user.id && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => toggleActive(u)}
                                    className="btn-outline px-2.5 py-1 text-xs"
                                  >
                                    {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteUser(u.id)}
                                    className="btn-danger px-2.5 py-1"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <Pagination meta={meta} onPage={(p) => loadAll(p)} />
          </div>
        </div>
      </div>
    </>
  );
}