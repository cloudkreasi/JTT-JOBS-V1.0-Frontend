'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  MapPin,
  Phone,
  Send,
  Users,
} from 'lucide-react';
import { api, errMsg, FILE_BASE } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { dateID, joinRegion, salary } from '@/lib/format';
import { Company, Recruitment } from '@/lib/types';

interface PublicCompanyDetail extends Company {
  recruitments: Recruitment[];
}

export default function PublicCompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [company, setCompany] = useState<PublicCompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    api<{ data: PublicCompanyDetail }>(`/companies/public/${id}`)
      .then((res) => setCompany(res.data))
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [id]);

  const handleApplyClick = (job: Recruitment) => {
    const slug = job.slug || String(job.id);
    if (!user) {
      router.push(`/login?tab=candidate&redirect=/jobs/${slug}/apply`);
      return;
    }
    if (user.role === 'candidate') {
      router.push(`/jobs/${slug}/apply`);
    } else {
      router.push(`/jobs/${slug}`);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">
        Memuat profil perusahaan...
      </div>
    );
  }

  if (error || !company) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="alert-error">{error || 'Perusahaan tidak ditemukan'}</div>
        <Link href="/" className="btn-outline mt-4 inline-flex items-center">
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const rawLogo = company.logo_path || '';
  const companyLogo = rawLogo
    ? rawLogo.startsWith('http')
      ? rawLogo
      : `${FILE_BASE}${rawLogo}`
    : '';

  const regionText = joinRegion([
    company.village_name,
    company.district_name,
    company.regency_name,
    company.province_name,
  ]);

  const jobs = company.recruitments ?? [];

  return (
    <div className="min-h-screen bg-slate-50/60 pb-16">
      {/* Header Banner */}
      <div className="border-b border-blue-100 bg-gradient-to-r from-[#EFF6FF] via-white to-[#E8F1FF]">
        <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center text-sm font-medium text-slate-600 transition hover:text-brand-blue"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali
          </button>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4 sm:items-center">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                {companyLogo ? (
                  <img
                    src={companyLogo}
                    alt={company.name}
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <Building2 className="h-9 w-9 text-brand-blue" />
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                    {company.name}
                  </h1>
                  {company.is_verified === 1 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Terverifikasi
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-slate-600 sm:text-sm">
                  {company.industry && (
                    <span className="inline-flex items-center gap-1.5">
                      <Briefcase className="h-4 w-4 text-brand-blue" />
                      {company.industry}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-brand-blue" />
                    {company.company_size
                      ? `${company.company_size} karyawan`
                      : 'Ukuran perusahaan belum dicantumkan'}
                  </span>
                  {regionText && (
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-brand-blue" />
                      {company.regency_name
                        ? `${company.regency_name}, ${company.province_name}`
                        : company.province_name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {company.website && (
              <a
                href={company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline inline-flex shrink-0 items-center gap-2 self-start text-xs sm:self-center"
              >
                <Globe className="h-4 w-4 text-brand-blue" />
                Kunjungi Website
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Konten Utama */}
      <div className="mx-auto mt-6 max-w-5xl space-y-6 px-4 sm:px-6">
        {/* Kartu Informasi & Deskripsi Perusahaan */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Kolom Kiri: Tentang Perusahaan */}
          <div className="card lg:col-span-2">
            <h2 className="text-lg font-bold text-slate-900">
              Tentang Perusahaan
            </h2>
            {company.description ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {company.description}
              </p>
            ) : (
              <p className="mt-3 text-sm italic text-slate-400">
                Perusahaan belum menambahkan deskripsi profil.
              </p>
            )}
          </div>

          {/* Kolom Kanan: Ringkasan Info */}
          <div className="card space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Informasi Perusahaan
            </h2>

            <div className="space-y-3.5 text-sm">
              <div className="flex items-start gap-3">
                <Briefcase className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Bidang Industri
                  </p>
                  <p className="font-medium text-slate-800">
                    {company.industry || '-'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Jumlah Karyawan
                  </p>
                  <p className="font-medium text-slate-800">
                    {company.company_size || '-'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-400">
                    Lokasi Kantor
                  </p>
                  <p className="font-medium text-slate-800">
                    {regionText || '-'}
                  </p>
                  {company.detail_address && (
                    <p className="mt-0.5 text-xs text-slate-600">
                      {company.detail_address}
                    </p>
                  )}
                </div>
              </div>

              {company.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                  <div>
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      Kontak
                    </p>
                    <p className="font-medium text-slate-800">{company.phone}</p>
                  </div>
                </div>
              )}

              {company.website && (
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase text-slate-400">
                      Website
                    </p>
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block truncate font-medium text-brand-blue hover:underline"
                    >
                      {company.website}
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Daftar Lowongan dari Perusahaan Ini */}
        <div className="pt-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Lowongan Aktif di {company.name}
              </h2>
              <p className="text-xs text-slate-500">
                Posisi yang saat ini sedang dibuka oleh perusahaan ini
              </p>
            </div>
            <span className="rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-brand-blue">
              {jobs.length} posisi tersedia
            </span>
          </div>

          {jobs.length === 0 ? (
            <div className="card py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-brand-blue">
                <Briefcase className="h-6 w-6" />
              </div>
              <p className="mt-3 text-sm font-bold text-slate-800">
                Belum ada lowongan aktif saat ini
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Silakan cek kembali di lain waktu untuk peluang terbaru dari{' '}
                {company.name}.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {jobs.map((job) => {
                const jobSlug = job.slug || String(job.id);
                return (
                  <div
                    key={job.id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-brand-blue">
                          {job.employment_type_name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
                          <Clock className="h-3 w-3" /> Tutup:{' '}
                          {dateID(job.closed_at)}
                        </span>
                      </div>

                      <Link href={`/jobs/${jobSlug}`} className="mt-3 block">
                        <h3 className="line-clamp-1 text-lg font-bold text-slate-900 transition group-hover:text-brand-blue">
                          {job.title}
                        </h3>
                      </Link>

                      <div className="mt-3 space-y-1.5 text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                          <Briefcase className="h-3.5 w-3.5 shrink-0 text-brand-blue/70" />
                          <span>{job.category_name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-blue/70" />
                          <span>
                            {job.regency_name
                              ? `${job.regency_name}, ${job.province_name}`
                              : job.province_name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-blue/70" />
                          <span>
                            Periode: {dateID(job.opened_at)} –{' '}
                            {dateID(job.closed_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3.5">
                      <div className="flex items-baseline justify-between">
                        <span className="text-[11px] font-medium text-slate-400">
                          Estimasi Gaji
                        </span>
                        <p className="text-sm font-bold text-slate-900">
                          {salary(
                            job.salary_min,
                            job.salary_max,
                            job.hide_salary
                          )}
                        </p>
                      </div>

                      <div className="mt-3 flex gap-2.5">
                        <Link
                          href={`/jobs/${jobSlug}`}
                          className="btn-outline flex-1 text-xs"
                        >
                          Detail Lowongan
                        </Link>
                        {(!user || user.role === 'candidate') && (
                          <button
                            type="button"
                            onClick={() => handleApplyClick(job)}
                            className="btn flex-1 text-xs"
                          >
                            <Send className="mr-1.5 h-3.5 w-3.5" /> Lamar Cepat
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}