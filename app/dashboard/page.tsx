'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Clock, Edit3, Eye, LogOut, Plus, RefreshCw, ShieldAlert, Trash2, Users } from 'lucide-react';
import { api, errMsg, qs } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateID, titleCaseRegion } from '@/lib/format';
import { Meta, Recruitment } from '@/lib/types';
import Pagination from '@/components/Pagination';
import RoleGuard from '@/components/RoleGuard';
import StatusBadge from '@/components/StatusBadge';

export default function CompanyDashboardPage() {
  const { user, loading: authLoading, refreshUser, logout } = useAuth();
  const [jobs, setJobs] = useState<Recruitment[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState('');

  const isPendingCompany =
    user?.role === 'company' && !user.companies.some((c) => c.isVerified);

  const loadJobs = useCallback(async (page = 1) => {
    setLoading(true);
    setError('');
    try {
      const res = await api<{ data: Recruitment[]; meta: Meta }>(
        '/recruitments/manage/list' +
          qs({
            page,
            limit: 10,
          })
      );
      setJobs(res.data);
      setMeta(res.meta);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (isPendingCompany) {
      setLoading(false);
      return;
    }
    loadJobs(1);
  }, [authLoading, isPendingCompany, loadJobs]);

  const handleCheckApproval = async () => {
    setCheckingStatus(true);
    await refreshUser();
    setCheckingStatus(false);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Hapus lowongan ini beserta data lamarannya?')) return;
    try {
      await api(`/recruitments/${id}`, { method: 'DELETE' });
      loadJobs(meta?.page ?? 1);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  if (!authLoading && isPendingCompany) {
    const companyName = user?.companies?.[0]?.companyName || 'Perusahaan Anda';
    return (
      <RoleGuard roles={['company', 'admin', 'super_admin']}>
        <div className="mx-auto max-w-2xl px-4 py-14">
          <div className="card text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <Clock className="h-7 w-7" />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
              <ShieldAlert className="h-3.5 w-3.5" /> Status Akun: Menunggu Persetujuan Admin (Pending)
            </span>

            <h1 className="mt-4 text-xl font-extrabold text-brand-dark">
              Akun {companyName} Sedang Ditinjau
            </h1>

            <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-slate-600">
              Terima kasih telah mendaftar dan memverifikasi email perusahaan Anda. Saat ini tim Admin sedang memverifikasi legalitas dan data perusahaan Anda.
              Selama masa peninjauan, Anda belum dapat mengakses fitur dashboard, mengubah profil, maupun memposting lowongan pekerjaan.
            </p>

            
          </div>
        </div>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard roles={['company', 'admin', 'super_admin']}>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-10">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-brand-dark">Dashboard Rekrutmen Perusahaan</h1>
            <p className="text-xs text-slate-500">
              Kelola profil perusahaan (NPWP/NIB), lowongan kerja aktif, dan daftar pelamar.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/dashboard/company" className="btn-outline">
              <Building2 className="mr-1.5 h-4 w-4" /> Profil Perusahaan
            </Link>
            <Link href="/dashboard/recruitments/new" className="btn">
              <Plus className="mr-1.5 h-4 w-4" /> Posting Lowongan Baru
            </Link>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {/* RECRUITMENTS TABLE */}
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="th">Posisi & Bidang</th>
                  <th className="th">Perusahaan</th>
                  <th className="th">Tipe & Provinsi</th>
                  <th className="th">Periode</th>
                  <th className="th">Pelamar</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="td py-10 text-center text-slate-500">
                      Memuat daftar lowongan...
                    </td>
                  </tr>
                ) : jobs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="td py-10 text-center text-slate-500">
                      Belum ada lowongan. Klik "Posting Lowongan Baru" untuk mulai merekrut.
                    </td>
                  </tr>
                ) : (
                  jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-slate-50/70">
                      <td className="td">
                        <p className="font-bold text-slate-800">{j.title}</p>
                        <p className="text-xs text-slate-500">{j.category_name}</p>
                      </td>
                      <td className="td font-medium text-slate-700">{j.company_name}</td>
                      <td className="td">
                        <span className="rounded bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand-blue">
                          {j.employment_type_name}
                        </span>
                        <p className="mt-1 text-xs text-slate-500">{titleCaseRegion(j.province_name)}</p>
                      </td>
                      <td className="td text-xs text-slate-600">
                        {dateID(j.opened_at)} – {dateID(j.closed_at)}
                      </td>
                      <td className="td">
                        <Link
                          href={`/dashboard/recruitments/${j.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-brand-blue hover:bg-blue-100"
                        >
                          <Users className="h-3.5 w-3.5" /> {j.applicants_count ?? 0} Pelamar
                        </Link>
                      </td>
                      <td className="td">
                        <StatusBadge status={j.status} />
                      </td>
                      <td className="td text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/dashboard/recruitments/${j.id}`}
                            className="btn-outline px-2.5 py-1.5 text-xs"
                            title="Lihat Pelamar & Edit"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            href={`/dashboard/recruitments/${j.id}?edit=1`}
                            className="btn-outline px-2.5 py-1.5 text-xs"
                            title="Edit Lowongan"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            onClick={() => handleDelete(j.id)}
                            className="btn-danger px-2.5 py-1.5"
                            title="Hapus Lowongan"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <Pagination meta={meta} onPage={(p) => loadJobs(p)} />
      </div>
    </RoleGuard>
  );
}