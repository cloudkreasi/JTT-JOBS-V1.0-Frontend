'use client';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Layers,
  Mail,
  MapPin,
  MessageCircle,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { api, errMsg, FILE_BASE, openProtectedFile, qs } from '@/lib/api';
import { dateID, titleCaseRegion } from '@/lib/format';
import { Applicant, ApplicationStatus, Meta, Recruitment } from '@/lib/types';
import Pagination from '@/components/Pagination';
import RecruitmentForm from '@/components/RecruitmentForm';
import RoleGuard from '@/components/RoleGuard';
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

const STAGE_TABS: { key: '' | ApplicationStatus; label: string }[] = [
  { key: '', label: 'Semua' },
  { key: 'submitted', label: 'Terkirim' },
  { key: 'reviewed', label: 'Ditinjau' },
  { key: 'interview', label: 'Interview' },
  { key: 'accepted', label: 'Diterima' },
  { key: 'rejected', label: 'Ditolak' },
];

function getInitials(name?: string) {
  if (!name) return 'K';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function SidebarMultiSelect({
  label,
  placeholder,
  options,
  selected,
  onChange,
  searchable = false,
}: {
  label: string;
  placeholder: string;
  options: MasterOption[];
  selected: string[];
  onChange: (next: string[]) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [innerQuery, setInnerQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  return (
    <div ref={containerRef} className="relative">
      <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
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

      {open && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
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

          <div className="max-h-52 overflow-y-auto p-1.5">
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
        </div>
      )}
    </div>
  );
}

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

function normalizeCvPath(raw?: string | null) {
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
  // Ambil nama file saja (setelah slash terakhir) lalu paksa ke /uploads/cv/
  const filename = raw.split('/').filter(Boolean).pop();
  return filename ? `/uploads/cv/${filename}` : '';
}

function calcExperienceMonths(experiences?: Applicant['experiences']): number {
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

function ManageRecruitmentContent() {
  const { id } = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const [editMode, setEditMode] = useState(searchParams.get('edit') === '1');

  const [job, setJob] = useState<Recruitment | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [provinces, setProvinces] = useState<MasterOption[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [statusFilter, setStatusFilter] = useState<'' | ApplicationStatus>('');
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({
    all: 0,
    submitted: 0,
    reviewed: 0,
    interview: 0,
    accepted: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // State Filter Kandidat
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEducations, setSelectedEducations] = useState<string[]>([]);
  const [selectedExpRanges, setSelectedExpRanges] = useState<string[]>([]);
  const [selectedProvinces, setSelectedProvinces] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<'newest' | 'asc' | 'desc'>('newest');

  // Modal detail kandidat
  const [selectedApplicant, setSelectedApplicant] = useState<Applicant | null>(null);

  const loadAll = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError('');
      try {
        const [jRes, aRes, provRes] = await Promise.all([
          api<{ data: Recruitment }>(`/recruitments/${id}`),
          api<{ data: Applicant[]; meta: Meta; counts?: Record<string, number> }>(
            `/recruitments/${id}/applications` +
              qs({ status: statusFilter || undefined, page, limit: 50 })
          ),
          api<{ data: MasterOption[] }>('/master/provinces').catch(() =>
            api<{ provinces: MasterOption[] }>('/master/all').then((r) => ({
              data: r.provinces ?? [],
            }))
          ),
        ]);

        setJob(jRes.data);
        setApplicants(Array.isArray(aRes.data) ? aRes.data : []);
        setMeta(aRes.meta);
        if (aRes.counts) {
          setStatusCounts(aRes.counts);
        }
        setProvinces(
          Array.isArray(provRes?.data)
            ? provRes.data.map((p) => ({
                id: String(p.id),
                name: titleCaseRegion(p.name),
              }))
            : []
        );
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

  const availableSkillOptions = useMemo<MasterOption[]>(() => {
    const map = new Map<string, string>();
    applicants.forEach((a) => {
      if (!a.skills) return;
      a.skills
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((sk) => {
          const key = sk.toLowerCase();
          if (!map.has(key)) map.set(key, sk);
        });
    });
    return Array.from(map.entries())
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([key, label]) => ({ id: key, name: label }));
  }, [applicants]);

  const handleStatusChange = async (appId: number, status: ApplicationStatus) => {
    try {
      const target = applicants.find((a) => a.id === appId);
      const oldStatus = target?.status;

      await api(`/applications/${appId}/status`, { method: 'PATCH', body: { status } });

      if (oldStatus && oldStatus !== status) {
        setStatusCounts((prev) => ({
          ...prev,
          [oldStatus]: Math.max(0, (prev[oldStatus] ?? 0) - 1),
          [status]: (prev[status] ?? 0) + 1,
        }));
      }

      setApplicants((prev) => {
        const updated = prev.map((a) => (a.id === appId ? { ...a, status } : a));
        return statusFilter ? updated.filter((a) => a.status === statusFilter) : updated;
      });
      setSelectedApplicant((prev) => (prev && prev.id === appId ? { ...prev, status } : prev));
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const filteredApplicants = useMemo(() => {
    return applicants
      .filter((a) => {
        const raw = a as any;
        const city = titleCaseRegion(raw.regency_name);
        const provName = titleCaseRegion(raw.province_name);

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchName = a.candidate_name?.toLowerCase().includes(q);
          const matchHeadline = a.headline?.toLowerCase().includes(q);
          const matchInst = a.institution?.toLowerCase().includes(q);
          const matchMajor = a.major?.toLowerCase().includes(q);
          const matchCity = city.toLowerCase().includes(q);
          const matchProv = provName.toLowerCase().includes(q);
          const matchSkills = a.skills?.toLowerCase().includes(q);
          const matchExp = a.experiences?.some(
            (e) =>
              e.job_title?.toLowerCase().includes(q) ||
              e.company_name?.toLowerCase().includes(q)
          );
          if (
            !matchName &&
            !matchHeadline &&
            !matchInst &&
            !matchMajor &&
            !matchCity &&
            !matchProv &&
            !matchSkills &&
            !matchExp
          ) {
            return false;
          }
        }

        if (selectedEducations.length > 0) {
          const edu = (a.education_level || '').toLowerCase();
          const matchesEdu = selectedEducations.some((target) => {
            const t = target.toLowerCase();
            if (t === 'd4 / s1') return edu.includes('s1') || edu.includes('d4') || edu.includes('sarjana');
            if (t === 'sma/smk') return edu.includes('sma') || edu.includes('smk');
            if (t === 'd1/d2') return edu.includes('d1') || edu.includes('d2');
            return edu.includes(t);
          });
          if (!matchesEdu) return false;
        }

        if (selectedExpRanges.length > 0) {
          const yrs = calcExperienceMonths(a.experiences) / 12;
          const matchesAnyExp = selectedExpRanges.some((range) => {
            if (range === '0') return yrs <= 0;
            if (range === '1-2') return yrs > 0 && yrs <= 2;
            if (range === '3-5') return yrs > 2 && yrs <= 5;
            if (range === '5+') return yrs > 5;
            return false;
          });
          if (!matchesAnyExp) return false;
        }

        if (selectedProvinces.length > 0) {
          const matchesAnyProv = selectedProvinces.some((provId) => {
            const provObj = provinces.find((p) => String(p.id) === provId);
            const targetProvName = (provObj?.name || '').toLowerCase();

            const matchProvId =
              raw.province_id != null && String(raw.province_id) === provId;
            const matchRegencyPrefix =
              raw.regency_id != null && String(raw.regency_id).startsWith(provId);
            const matchProvName =
              targetProvName && provName.toLowerCase() === targetProvName;

            return matchProvId || matchRegencyPrefix || matchProvName;
          });
          if (!matchesAnyProv) return false;
        }

        if (selectedSkills.length > 0) {
          const candSkills = (a.skills || '')
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          const matchesSkill = selectedSkills.some((sk) => candSkills.includes(sk));
          if (!matchesSkill) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortOrder === 'asc') return a.candidate_name.localeCompare(b.candidate_name);
        if (sortOrder === 'desc') return b.candidate_name.localeCompare(a.candidate_name);
        return b.id - a.id;
      });
  }, [
    applicants,
    provinces,
    searchQuery,
    selectedEducations,
    selectedExpRanges,
    selectedProvinces,
    selectedSkills,
    sortOrder,
  ]);

  const activeFilterChips = useMemo(() => {
    const chips: { key: string; label: string; onRemove: () => void }[] = [];

    selectedEducations.forEach((eduId) => {
      const name = EDUCATION_OPTIONS.find((e) => String(e.id) === eduId)?.name || eduId;
      chips.push({
        key: `edu-${eduId}`,
        label: name,
        onRemove: () =>
          setSelectedEducations((prev) => prev.filter((item) => item !== eduId)),
      });
    });

    selectedExpRanges.forEach((expId) => {
      const name = EXPERIENCE_OPTIONS.find((e) => String(e.id) === expId)?.name || expId;
      chips.push({
        key: `exp-${expId}`,
        label: name,
        onRemove: () =>
          setSelectedExpRanges((prev) => prev.filter((item) => item !== expId)),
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

    selectedSkills.forEach((skId) => {
      const name = availableSkillOptions.find((s) => String(s.id) === skId)?.name || skId;
      chips.push({
        key: `sk-${skId}`,
        label: name,
        onRemove: () =>
          setSelectedSkills((prev) => prev.filter((item) => item !== skId)),
      });
    });

    return chips;
  }, [
    selectedEducations,
    selectedExpRanges,
    selectedProvinces,
    selectedSkills,
    provinces,
    availableSkillOptions,
  ]);

  const hasActiveFilters = Boolean(searchQuery || activeFilterChips.length > 0);

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedEducations([]);
    setSelectedExpRanges([]);
    setSelectedProvinces([]);
    setSelectedSkills([]);
  };

  const renderApplicantDetailModal = (applicant: Applicant) => {
    const raw = applicant as any;
    const cvLink = normalizeCvPath(applicant.cv_snapshot_path || applicant.cv_path);
    const waUrl = applicant.phone ? formatWhatsAppUrl(applicant.phone) : '';
    const emailHref = buildEmailHref(applicant.candidate_email, job?.title);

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

    const birthPlaceStr = raw.birth_place ? String(raw.birth_place).trim() : '';
    const birthDateStr = raw.birth_date ? dateID(String(raw.birth_date).slice(0, 10)) : '';
    const ttl = birthPlaceStr && birthDateStr ? `${birthPlaceStr}, ${birthDateStr}` : birthPlaceStr || birthDateStr || '-';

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
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-slate-50/70 px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-blue-50">
                {applicant.photo_path ? (
                  <img
                    src={resolveFileUrl(applicant.photo_path)}
                    alt={applicant.candidate_name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm font-extrabold text-brand-blue">
                    {getInitials(applicant.candidate_name)}
                  </div>
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-extrabold text-brand-dark sm:text-lg">
                    {applicant.candidate_name}
                  </h2>
                  <StatusBadge status={applicant.status} />
                </div>
                {applicant.headline && (
                  <p className="mt-0.5 text-xs font-semibold text-brand-blue">{applicant.headline}</p>
                )}
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Melamar pada {dateID(applicant.applied_at)}
                </p>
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

          {/* QUICK ACTION BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white px-6 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={emailHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-brand-blue/30 bg-brand-light/60 px-3 py-1.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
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
                <button
                  type="button"
                  onClick={() => openProtectedFile(cvLink).catch((e) => setError(errMsg(e)))}
                  className="btn-outline px-3 py-1.5 text-xs"
                >
                  <FileText className="mr-1.5 h-3.5 w-3.5" /> Buka CV
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium text-slate-500">Status:</span>
              <select
                className="input w-auto py-1 text-xs font-semibold"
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

          {/* MODAL BODY */}
          <div className="space-y-5 overflow-y-auto px-6 py-5 text-xs">
            {applicant.cover_letter && (
              <div className="rounded-2xl border border-amber-200/70 bg-amber-50/60 p-4">
                <p className="font-bold uppercase tracking-wider text-amber-800">
                  Catatan / Cover Letter Pelamar
                </p>
                <p className="mt-1.5 whitespace-pre-line leading-relaxed text-slate-700">
                  {applicant.cover_letter}
                </p>
              </div>
            )}

            {/* 1. BIODATA */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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
                  <span className="text-slate-400">Tempat, Tanggal Lahir</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{ttl}</p>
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

            {/* 2. PENDIDIKAN */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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

            {/* 3. PENGALAMAN KERJA */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
                <Briefcase className="h-4 w-4 text-brand-blue" />
                <h3 className="text-sm font-bold text-brand-dark">
                  3. Riwayat Pengalaman Kerja ({applicant.experiences?.length ?? 0})
                </h3>
              </div>

              {applicant.experiences && applicant.experiences.length > 0 ? (
                <div className="space-y-3">
                  {applicant.experiences.map((exp) => (
                    <div
                      key={exp.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5"
                    >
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
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-600">
                          {exp.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500">
                  Fresh Graduate / Belum mencantumkan riwayat pengalaman kerja.
                </p>
              )}
            </div>

            {/* 4. SKILLS */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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

            {/* 5. SERTIFIKASI */}
            <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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
              <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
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

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-3">
            <button type="button" onClick={() => setSelectedApplicant(null)} className="btn text-xs">
              Tutup Detail
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50/60 pb-12">
      {selectedApplicant && renderApplicantDetailModal(selectedApplicant)}

      <div className="mx-auto max-w-[1360px] space-y-5 px-4 pt-5 sm:px-6 lg:px-8">
        {/* TOP HEADER CARD */}
        {job && (
          <div className="rounded-2xl border border-slate-200/90 bg-white px-4 py-4 shadow-2xs sm:px-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3.5">
                <Link
                  href="/dashboard"
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:border-brand-blue hover:bg-blue-50 hover:text-brand-blue"
                  title="Kembali ke Dashboard Rekrutmen"
                >
                  <ArrowLeft className="h-4 w-4" />
                </Link>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-lg font-extrabold text-brand-dark sm:text-xl">
                      {job.title}
                    </h1>
                    <StatusBadge status={job.status} />
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {job.company_name}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="h-3.5 w-3.5 text-slate-400" />
                      {job.category_name}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {job.employment_type_name}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {titleCaseRegion(job.province_name)}
                    </span>
                    {job.min_experience && (
                      <>
                        <span className="text-slate-300">•</span>
                        <span>{job.min_experience}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-slate-100 pt-3 sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <Users className="h-3.5 w-3.5 text-brand-blue" />
                  <strong className="font-bold text-slate-900">
                    {statusCounts.all ?? meta?.total ?? applicants.length}
                  </strong>{' '}
                  Pelamar
                </div>

                <button
                  type="button"
                  onClick={() => setEditMode((v) => !v)}
                  className="btn-outline px-3.5 py-2 text-xs font-semibold"
                >
                  {editMode ? (
                    <>
                      <Users className="mr-1.5 h-3.5 w-3.5" /> Daftar Pelamar
                    </>
                  ) : (
                    <>
                      <Edit3 className="mr-1.5 h-3.5 w-3.5" /> Edit Lowongan
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <div className="card py-12 text-center text-sm text-slate-500">Memuat data...</div>
        ) : editMode && job ? (
          <div className="card">
            <h2 className="mb-5 text-lg font-extrabold text-brand-dark">
              Edit Lowongan: {job.title}
            </h2>
            <RecruitmentForm initial={job} />
          </div>
        ) : (
          job && (
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              {/* SIDEBAR KIRI: FILTER KANDIDAT */}
              <aside className="lg:sticky lg:top-20 lg:col-span-3">
                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <span className="flex items-center gap-2 text-xs font-bold text-slate-800">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-brand-blue" />
                      Filter Kandidat
                    </span>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={resetFilters}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </button>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-3.5">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                        Kata Kunci
                      </label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Nama, kampus, jurusan, skill..."
                          className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 outline-none transition focus:border-brand-blue focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                    </div>

                    <SidebarMultiSelect
                      label="Pendidikan Terakhir"
                      placeholder="Semua Pendidikan"
                      options={EDUCATION_OPTIONS}
                      selected={selectedEducations}
                      onChange={setSelectedEducations}
                    />

                    <SidebarMultiSelect
                      label="Pengalaman Kerja"
                      placeholder="Semua Pengalaman"
                      options={EXPERIENCE_OPTIONS}
                      selected={selectedExpRanges}
                      onChange={setSelectedExpRanges}
                    />

                    <SidebarMultiSelect
                      label="Domisili (Provinsi)"
                      placeholder="Semua Provinsi"
                      options={provinces}
                      selected={selectedProvinces}
                      onChange={setSelectedProvinces}
                      searchable
                    />

                    {availableSkillOptions.length > 0 && (
                      <SidebarMultiSelect
                        label="Keahlian / Skills"
                        placeholder="Semua Keahlian"
                        options={availableSkillOptions}
                        selected={selectedSkills}
                        onChange={setSelectedSkills}
                        searchable
                      />
                    )}
                  </div>
                </div>
              </aside>

              {/* KOLOM KANAN: TAB TAHAPAN + CHIPS + DAFTAR PELAMAR */}
              <main className="space-y-4 lg:col-span-9">
                {/* TAB TAHAPAN SELEKSI & SORTING */}
                <div className="rounded-2xl border border-slate-200/90 bg-white px-4 shadow-2xs sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="-mb-px flex gap-1 overflow-x-auto sm:gap-5">
                      {STAGE_TABS.map((tab) => {
                        const isActive = statusFilter === tab.key;
                        const count = tab.key === '' ? (statusCounts.all ?? 0) : (statusCounts[tab.key] ?? 0);
                        return (
                          <button
                            key={tab.key || 'all'}
                            type="button"
                            onClick={() => setStatusFilter(tab.key)}
                            className={`shrink-0 border-b-2 px-1.5 py-3.5 text-xs font-bold transition ${
                              isActive
                                ? 'border-brand-blue text-brand-blue'
                                : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                            }`}
                          >
                            {tab.label}
                            <span
                              className={`ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                isActive
                                  ? 'bg-blue-50 text-brand-blue'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 py-2">
                      <span className="text-[11px] font-medium text-slate-400">Urutkan:</span>
                      <select
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value as 'newest' | 'asc' | 'desc')}
                        className="h-8 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none transition focus:border-brand-blue"
                      >
                        <option value="newest">Terbaru Melamar</option>
                        <option value="asc">Nama (A - Z)</option>
                        <option value="desc">Nama (Z - A)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* ACTIVE FILTER CHIPS */}
                {activeFilterChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 px-1">
                    <span className="text-[11px] font-medium text-slate-400">Filter aktif:</span>
                    {activeFilterChips.map((chip) => (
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
                )}

                {/* DAFTAR KARTU PELAMAR */}
                {filteredApplicants.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
                    <Users className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-2.5 text-sm font-semibold text-slate-600">
                      {applicants.length === 0
                        ? 'Belum ada pelamar untuk lowongan ini'
                        : 'Tidak ada pelamar yang cocok dengan filter'}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {applicants.length === 0
                        ? 'Pelamar yang mengirimkan lamaran akan otomatis tampil di sini.'
                        : 'Coba ubah atau reset pilihan filter di panel samping.'}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {filteredApplicants.map((a) => {
                      const raw = a as any;
                      const cvLink = normalizeCvPath(a.cv_snapshot_path || a.cv_path);
                      const waUrl = a.phone ? formatWhatsAppUrl(a.phone) : '';
                      const emailHref = buildEmailHref(a.candidate_email, job.title);
                      const expMonths = calcExperienceMonths(a.experiences);
                      const locationLabel = [
                        titleCaseRegion(raw.regency_name),
                        titleCaseRegion(raw.province_name),
                      ]
                        .filter(Boolean)
                        .join(', ');

                      const skillList = a.skills
                        ? a.skills
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean)
                        : [];
                      const visibleSkills = skillList.slice(0, 5);
                      const remainingSkills = Math.max(0, skillList.length - 5);

                      return (
                        <div
                          key={a.id}
                          className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 hover:shadow-sm sm:p-5"
                        >
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            {/* KIRI: AVATAR + INFO KANDIDAT */}
                            <div className="flex flex-1 items-start gap-3.5">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-blue-50">
                                {a.photo_path ? (
                                  <img
                                    src={resolveFileUrl(a.photo_path)}
                                    alt={a.candidate_name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-xs font-extrabold text-brand-blue">
                                    {getInitials(a.candidate_name)}
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedApplicant(a)}
                                    className="text-left text-base font-bold text-brand-dark hover:text-brand-blue hover:underline"
                                  >
                                    {a.candidate_name}
                                  </button>
                                  <StatusBadge status={a.status} />
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                  {a.headline && (
                                    <span className="font-medium text-slate-700">{a.headline}</span>
                                  )}
                                  {a.headline && <span className="text-slate-300">•</span>}
                                  {locationLabel && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="h-3.5 w-3.5 text-slate-400" />{' '}
                                      {locationLabel}
                                    </span>
                                  )}
                                  {locationLabel && <span className="text-slate-300">•</span>}
                                  <span className="font-medium text-brand-blue">
                                    {formatExperienceDuration(expMonths)}
                                  </span>
                                  <span className="text-slate-300">•</span>
                                  <span>Melamar {dateID(a.applied_at)}</span>
                                </div>

                                {/* KOTAK RINGKASAN PENGALAMAN (KIRI) & PENDIDIKAN (KANAN) */}
                                <div className="mt-3 grid gap-2.5 rounded-xl bg-slate-50/80 p-3 text-xs sm:grid-cols-2">
                                  {/* KIRI: PENGALAMAN TERAKHIR */}
                                  <div className="flex items-start gap-2">
                                    <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    <div className="min-w-0">
                                      <span className="text-[11px] font-medium text-slate-400">
                                        Pengalaman Terakhir
                                      </span>
                                      {a.experiences && a.experiences.length > 0 ? (
                                        <p className="mt-0.5 truncate font-semibold text-slate-800">
                                          {a.experiences[0].job_title}{' '}
                                          <span className="font-normal text-slate-500">
                                            di {a.experiences[0].company_name}
                                          </span>
                                        </p>
                                      ) : (
                                        <p className="mt-0.5 text-slate-500">Fresh Graduate</p>
                                      )}
                                    </div>
                                  </div>

                                  {/* KANAN: PENDIDIKAN */}
                                  <div className="flex items-start gap-2">
                                    <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                                    <div className="min-w-0">
                                      <span className="text-[11px] font-medium text-slate-400">
                                        Pendidikan
                                      </span>
                                      {a.education_level || a.institution ? (
                                        <p className="mt-0.5 truncate font-semibold text-slate-800">
                                          {a.institution || '-'}{' '}
                                          <span className="font-normal text-slate-500">
                                            ({a.education_level}
                                            {a.major ? ` · ${a.major}` : ''})
                                          </span>
                                        </p>
                                      ) : (
                                        <p className="mt-0.5 text-slate-400">Belum dilengkapi</p>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* SKILLS */}
                                {skillList.length > 0 && (
                                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                                    {visibleSkills.map((sk, idx) => (
                                      <span
                                        key={idx}
                                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600"
                                      >
                                        {sk}
                                      </span>
                                    ))}
                                    {remainingSkills > 0 && (
                                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                                        +{remainingSkills}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* KANAN: AKSI CEPAT */}
                            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 lg:flex-col lg:items-end lg:justify-start lg:border-t-0 lg:pt-0">
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedApplicant(a)}
                                  className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-brand-blue hover:text-brand-blue"
                                >
                                  <Eye className="h-3.5 w-3.5" /> Detail
                                </button>

                                <select
                                  className="h-8 rounded-xl bg-brand-blue px-3 text-xs font-semibold text-white outline-none transition hover:bg-blue-700"
                                  value={a.status}
                                  onChange={(e) =>
                                    handleStatusChange(a.id, e.target.value as ApplicationStatus)
                                  }
                                >
                                  <option value="submitted" className="bg-white text-slate-800">
                                    Terkirim
                                  </option>
                                  <option value="reviewed" className="bg-white text-slate-800">
                                    Ditinjau
                                  </option>
                                  <option value="interview" className="bg-white text-slate-800">
                                    Interview
                                  </option>
                                  <option value="accepted" className="bg-white text-slate-800">
                                    Diterima
                                  </option>
                                  <option value="rejected" className="bg-white text-slate-800">
                                    Ditolak
                                  </option>
                                </select>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {cvLink && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openProtectedFile(cvLink).catch((e) => setError(errMsg(e)))
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-brand-blue hover:bg-white hover:text-brand-blue"
                                  >
                                    <FileText className="h-3 w-3" /> CV
                                  </button>
                                )}
                                <a
                                  href={emailHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-brand-blue hover:bg-white hover:text-brand-blue"
                                >
                                  <Mail className="h-3 w-3" /> Email
                                </a>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-emerald-700"
                                  >
                                    <MessageCircle className="h-3 w-3" /> WA
                                  </a>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <Pagination meta={meta} onPage={(p) => loadAll(p)} />
              </main>
            </div>
          )
        )}
      </div>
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