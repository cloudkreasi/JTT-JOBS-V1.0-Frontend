'use client';
import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { api, errMsg, FILE_BASE, qs } from '@/lib/api';
import { dateID, titleCaseRegion } from '@/lib/format';
import { Applicant, ApplicationStatus, Meta, Recruitment } from '@/lib/types';
import Pagination from '@/components/Pagination';
import RecruitmentForm from '@/components/RecruitmentForm';
import RoleGuard from '@/components/RoleGuard';
import StatusBadge from '@/components/StatusBadge';

function formatWhatsAppUrl(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function buildEmailHref(email: string, jobTitle?: string) {
  const to = encodeURIComponent(email);
  const su = encodeURIComponent(
    jobTitle ? `Tindak Lanjut Lamaran - ${jobTitle}` : 'Tindak Lanjut Lamaran Kerja'
  );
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

function ManageRecruitmentContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const [editMode, setEditMode] = useState(searchParams.get('edit') === '1');

  const [job, setJob] = useState<Recruitment | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modal detail lengkap kandidat
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);

  const loadAll = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const [jRes, aRes] = await Promise.all([
          api<{ data: Recruitment }>(`/recruitments/${id}`),
          api<{ data: Applicant[]; meta: Meta }>(
            `/recruitments/${id}/applications` + qs({ status: statusFilter || undefined, page, limit: 10 })
          ),
        ]);
        setJob(jRes.data);
        setApplicants(aRes.data);
        setMeta(aRes.meta);
      } catch (e) {
        setError(errMsg(e));
      } finally {
        setLoading(false);
      }
    },
    [id, statusFilter]
  );

  useEffect(() => {
    loadAll(1);
  }, [loadAll]);

  const handleStatusChange = async (appId: number, status: ApplicationStatus) => {
    try {
      await api(`/applications/${appId}/status`, { method: 'PATCH', body: { status } });
      setApplicants((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      setSelectedApplicant((prev) => (prev && prev.id === appId ? { ...prev, status } : prev));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const renderApplicantDetailModal = (applicant: Applicant) => {
    const raw = applicant as any;
    const cvLink = applicant.cv_snapshot_path || applicant.cv_path;
    const waUrl = applicant.phone ? formatWhatsAppUrl(applicant.phone) : '';
    const emailHref = buildEmailHref(applicant.candidate_email, job?.title);

    // Pendidikan tambahan
    const extraEdus = parseJsonArray<{
      educationLevel?: string;
      education_level?: string;
      institution?: string;
      major?: string;
      graduationYear?: string;
      graduation_year?: string;
    }>(raw.additional_educations);

    // Sertifikasi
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

    // Portfolio
    let portItems = parseJsonArray<{
      id?: string;
      title?: string;
      url?: string;
      fileUrl?: string;
      file_url?: string;
      fileName?: string;
    }>(raw.portfolio_items);

    if (portItems.length === 0 && (applicant.portfolio_url || raw.portfolio_path || raw.portfolio_file_url)) {
      portItems = [
        {
          title: 'Portfolio Utama',
          url: applicant.portfolio_url || '',
          fileUrl: raw.portfolio_path || raw.portfolio_file_url || '',
          fileName: raw.portfolio_file_name || '',
        },
      ];
    }

    // Media Sosial (semua item dari social_media_items + fallback kolom lama)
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

    const skillTags = applicant.skills
      ? applicant.skills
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
        onClick={() => setSelectedApplicant(null)}
      >
        <div
          className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* MODAL HEADER */}
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-brand-blue/20 bg-white">
                {applicant.photo_path ? (
                  <img
                    src={resolveFileUrl(applicant.photo_path)}
                    alt={applicant.candidate_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-extrabold text-brand-dark">{applicant.candidate_name}</h2>
                  <StatusBadge status={applicant.status} />
                </div>
                {applicant.headline && <p className="mt-0.5 text-xs font-semibold text-brand-blue">{applicant.headline}</p>}
                <p className="mt-1 text-[11px] text-slate-500">Melamar pada {dateID(applicant.applied_at)}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedApplicant(null)}
              className="rounded-full p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
              title="Tutup detail kandidat"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* QUICK ACTION BAR (GMAIL, WA, CV, UBAH STATUS) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={emailHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-light/60 px-3 py-1.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
                title={`Kirim Gmail ke ${applicant.candidate_email}`}
              >
                <Mail className="h-3.5 w-3.5" /> {applicant.candidate_email}
              </a>

              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <MessageCircle className="h-3.5 w-3.5" /> WhatsApp ({applicant.phone})
                </a>
              )}

              {cvLink && (
                <a
                  href={resolveFileUrl(cvLink)}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  <FileText className="mr-1.5 h-3.5 w-3.5" /> Buka CV
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-slate-500">Status:</span>
              <select
                className="input w-auto py-1.5 text-xs font-semibold"
                value={applicant.status}
                onChange={(e) => handleStatusChange(applicant.id, e.target.value as ApplicationStatus)}
              >
                <option value="submitted">Terkirim</option>
                <option value="reviewed">Ditinjau</option>
                <option value="interview">Interview</option>
                <option value="accepted">Diterima</option>
                <option value="rejected">Ditolak</option>
              </select>
            </div>
          </div>

          {/* MODAL BODY (SCROLLABLE - SESUAI PROFIL KANDIDAT) */}
          <div className="space-y-6 overflow-y-auto px-6 py-5 text-xs">
            {/* CATATAN LAMARAN */}
            {applicant.cover_letter && (
              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-4">
                <p className="font-bold uppercase tracking-wider text-amber-800">Catatan / Cover Letter Pelamar</p>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-700">{applicant.cover_letter}</p>
              </div>
            )}

            {/* 1. BIODATA & RINGKASAN DIRI */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <User className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">1. Biodata & Ringkasan Diri</h3>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <span className="text-slate-400">Nama Lengkap</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{applicant.candidate_name}</p>
                </div>
                <div>
                  <span className="text-slate-400">Email</span>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    <a
                      href={emailHref}
                      target="_blank"
                      rel="noreferrer"
                      className="text-brand-blue hover:underline"
                    >
                      {applicant.candidate_email}
                    </a>
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">No. Handphone / WhatsApp</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{applicant.phone || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Jenis Kelamin</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{raw.gender || '-'}</p>
                </div>
                <div>
                  <span className="text-slate-400">Tanggal Lahir</span>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {raw.birth_date ? dateID(String(raw.birth_date).slice(0, 10)) : '-'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400">Domisili</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{domisili || '-'}</p>
                </div>
              </div>

              {raw.address && (
                <div>
                  <span className="text-slate-400">Alamat Lengkap</span>
                  <p className="mt-0.5 font-medium text-slate-700">{raw.address}</p>
                </div>
              )}

              {raw.summary && (
                <div className="pt-1">
                  <span className="text-slate-400">Tentang Saya (Summary)</span>
                  <p className="mt-1 whitespace-pre-line rounded-xl bg-slate-50 p-3 leading-relaxed text-slate-700">
                    {raw.summary}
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

              {applicant.education_level || applicant.institution ? (
                <div className="space-y-2.5">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-800">{applicant.institution || '-'}</span>
                      {raw.graduation_year && (
                        <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-2xs">
                          Lulus {raw.graduation_year}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-slate-600">
                      {applicant.education_level} {applicant.major ? `· ${applicant.major}` : ''}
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
                  3. Riwayat Pengalaman Kerja ({applicant.experiences?.length ?? 0})
                </h3>
              </div>

              {applicant.experiences && applicant.experiences.length > 0 ? (
                <div className="space-y-3">
                  {applicant.experiences.map((exp) => (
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
          </div>

          {/* MODAL FOOTER */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3.5">
            <button type="button" onClick={() => setSelectedApplicant(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-10">
      {/* MODAL DETAIL PROFIL KANDIDAT */}
      {selectedApplicant && renderApplicantDetailModal(selectedApplicant)}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/dashboard" className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-brand-blue">
          <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Dashboard
        </Link>
        {job && (
          <button onClick={() => setEditMode((v) => !v)} className="btn-outline text-xs">
            {editMode ? 'Lihat Daftar Pelamar' : 'Edit Detail Lowongan'}
          </button>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <div className="card text-center text-sm text-slate-500">Memuat data...</div>
      ) : editMode && job ? (
        <div className="card">
          <h1 className="mb-5 text-xl font-extrabold text-brand-dark">Edit Lowongan: {job.title}</h1>
          <RecruitmentForm initial={job} />
        </div>
      ) : (
        job && (
          <>
            {/* JOB HEADER */}
            <div className="card flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl font-extrabold text-brand-dark">{job.title}</h1>
                  <StatusBadge status={job.status} />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {job.company_name} · {job.category_name} · {job.employment_type_name} · {titleCaseRegion(job.province_name)}
                  {job.min_experience ? ` · ${job.min_experience}` : ''}
                </p>
                {job.benefits && job.benefits.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.benefits.map((b) => (
                      <span
                        key={b.id}
                        className="rounded-md bg-brand-light px-2 py-0.5 text-[11px] font-medium text-brand-blue"
                      >
                        {b.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <select
                  className="input text-xs"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="">Semua Status Pelamar</option>
                  <option value="submitted">Terkirim (Submitted)</option>
                  <option value="reviewed">Ditinjau (Reviewed)</option>
                  <option value="interview">Interview</option>
                  <option value="accepted">Diterima (Accepted)</option>
                  <option value="rejected">Ditolak (Rejected)</option>
                </select>
              </div>
            </div>

            {/* APPLICANTS LIST */}
            {applicants.length === 0 ? (
              <div className="card py-12 text-center text-sm text-slate-500">
                Belum ada pelamar untuk lowongan ini.
              </div>
            ) : (
              <div className="space-y-4">
                {applicants.map((a) => {
                  const cvLink = a.cv_snapshot_path || a.cv_path;
                  const waUrl = a.phone ? formatWhatsAppUrl(a.phone) : '';
                  const emailHref = buildEmailHref(a.candidate_email, job.title);

                  return (
                    <div key={a.id} className="card space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100">
                            {a.photo_path ? (
                              <img
                                src={resolveFileUrl(a.photo_path)}
                                alt={a.candidate_name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <User className="h-5 w-5 text-slate-400" />
                            )}
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <button
                                type="button"
                                onClick={() => setSelectedApplicant(a)}
                                className="text-left text-lg font-bold text-brand-dark hover:text-brand-blue hover:underline"
                              >
                                {a.candidate_name}
                              </button>
                              <StatusBadge status={a.status} />
                            </div>
                            {a.headline && <p className="text-xs font-medium text-brand-blue">{a.headline}</p>}

                            {/* PREVIEW KONTAK: GMAIL & NO TELEPON / WHATSAPP KANDIDAT */}
                            <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
                              <a
                                href={emailHref}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700 hover:border-brand-blue hover:text-brand-blue"
                                title={`Kirim Gmail ke ${a.candidate_email}`}
                              >
                                <Mail className="h-3.5 w-3.5 text-slate-400" /> {a.candidate_email}
                              </a>

                              {a.phone ? (
                                <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 font-semibold text-emerald-800">
                                  <Phone className="h-3.5 w-3.5 text-emerald-600" />
                                  <span>{a.phone}</span>
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="ml-1 inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                                      title="Hubungi via WhatsApp"
                                    >
                                      <MessageCircle className="h-3 w-3" /> WA
                                    </a>
                                  )}
                                </div>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-400">
                                  <Phone className="h-3.5 w-3.5" /> No. Telp belum diisi
                                </span>
                              )}

                              <span className="text-slate-400">· Melamar: {dateID(a.applied_at)}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedApplicant(a)}
                            className="btn px-3 py-1.5 text-xs"
                          >
                            <Eye className="mr-1.5 h-3.5 w-3.5" /> Detail Profil
                          </button>
                          {cvLink && (
                            <a
                              href={resolveFileUrl(cvLink)}
                              target="_blank"
                              rel="noreferrer"
                              className="btn-outline px-3 py-1.5 text-xs"
                            >
                              <FileText className="mr-1.5 h-3.5 w-3.5" /> Lihat CV
                            </a>
                          )}
                          <select
                            className="input w-auto py-1.5 text-xs font-semibold"
                            value={a.status}
                            onChange={(e) => handleStatusChange(a.id, e.target.value as ApplicationStatus)}
                          >
                            <option value="submitted">Terkirim</option>
                            <option value="reviewed">Ditinjau</option>
                            <option value="interview">Interview</option>
                            <option value="accepted">Diterima</option>
                            <option value="rejected">Ditolak</option>
                          </select>
                        </div>
                      </div>

                      <div className="grid gap-4 text-xs sm:grid-cols-2">
                        <div>
                          <p className="font-bold uppercase text-slate-400">
                            <GraduationCap className="mr-1 inline h-3.5 w-3.5" /> Pendidikan & Keahlian
                          </p>
                          <p className="mt-1 font-semibold text-slate-700">
                            {a.education_level
                              ? `${a.education_level} - ${a.institution} (${a.major || '-'})`
                              : 'Pendidikan belum diisi'}
                          </p>
                          {a.skills && <p className="mt-1 text-slate-600">Skills: {a.skills}</p>}
                        </div>

                        <div>
                          <p className="font-bold uppercase text-slate-400">
                            <Briefcase className="mr-1 inline h-3.5 w-3.5" /> Pengalaman Kerja ({a.experiences?.length ?? 0})
                          </p>
                          {a.experiences?.length ? (
                            <ul className="mt-1 space-y-1 text-slate-700">
                              {a.experiences.map((exp) => (
                                <li key={exp.id}>
                                  <strong>{exp.job_title}</strong> di {exp.company_name}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-1 text-slate-500">Fresh Graduate / Tanpa riwayat kerja</p>
                          )}
                        </div>
                      </div>

                      {a.cover_letter && (
                        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                          <span className="font-bold text-slate-500">Catatan Kandidat: </span>
                          {a.cover_letter}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <Pagination meta={meta} onPage={(p) => loadAll(p)} />
          </>
        )
      )}
    </div>
  );
}

export default function ManageRecruitmentPage() {
  return (
    <RoleGuard roles={['company', 'admin', 'super_admin']}>
      <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Memuat...</div>}>
        <ManageRecruitmentContent />
      </Suspense>
    </RoleGuard>
  );
}