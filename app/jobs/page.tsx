"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Mail,
  MapPin,
  RotateCcw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  X,
} from "lucide-react";
import { api, FILE_BASE, qs } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { salary } from "@/lib/format";
import { MasterItem, Meta, Recruitment, RegionItem } from "@/lib/types";

function resolveFileUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${FILE_BASE.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function toTitleCase(str?: string | null): string {
  if (!str) return "";
  return str
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatLocation(job: Recruitment): string {
  const regency = (job.regency_name || "")
    .replace(/^KOTA\s+ADM\.\s+/i, "")
    .replace(/^KAB\.\s+/i, "Kab. ");
  const parts = [toTitleCase(regency), toTitleCase(job.province_name)].filter(Boolean);
  return parts.length ? parts.join(", ") : "-";
}

export default function JobsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [sortBy, setSortBy] = useState<"all" | "recommended" | "newest">("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [regencyId, setRegencyId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [selectedTypeIds, setSelectedTypeIds] = useState<number[]>([]);

  const [provinces, setProvinces] = useState<RegionItem[]>([]);
  const [regencies, setRegencies] = useState<RegionItem[]>([]);
  const [categories, setCategories] = useState<MasterItem[]>([]);
  const [employmentTypes, setEmploymentTypes] = useState<MasterItem[]>([]);

  const [jobs, setJobs] = useState<Recruitment[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<number[]>([]);

  const [shareJob, setShareJob] = useState<Recruitment | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShareJob(null);
    };
    if (shareJob) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shareJob]);

  useEffect(() => {
    api<{
      categories: MasterItem[];
      employmentTypes: MasterItem[];
      provinces: RegionItem[];
    }>("/master/all")
      .then((m) => {
        setCategories(m.categories ?? []);
        setEmploymentTypes(m.employmentTypes ?? []);
        setProvinces(m.provinces ?? []);
      })
      .catch(() => {
        api<{ data: MasterItem[] }>("/master/employment-types")
          .then((res) => setEmploymentTypes(res.data ?? []))
          .catch(() => setEmploymentTypes([]));
        api<{ data: MasterItem[] }>("/master/categories")
          .then((res) => setCategories(res.data ?? []))
          .catch(() => setCategories([]));
        api<{ data: RegionItem[] }>("/master/provinces")
          .then((res) => setProvinces(res.data ?? []))
          .catch(() => setProvinces([]));
      });
  }, []);

  useEffect(() => {
    if (!provinceId) {
      setRegencies([]);
      setRegencyId("");
      return;
    }

    api<{ data: RegionItem[] }>(`/master/regencies${qs({ provinceId })}`)
      .then((res) => setRegencies(res.data ?? []))
      .catch(() => setRegencies([]));
  }, [provinceId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearchQuery(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const query = qs({
      page,
      limit: 12,
      sort: sortBy,
      q: searchQuery || undefined,
      provinceId: provinceId || undefined,
      regencyId: regencyId || undefined,
      categoryId: categoryId || undefined,
      employmentTypeIds: selectedTypeIds.length ? selectedTypeIds.join(",") : undefined,
    });

    api<{ data: Recruitment[]; meta: Meta }>(`/recruitments${query}`)
      .then((res) => {
        if (!active) return;
        setJobs(res.data ?? []);
        setMeta(res.meta ?? null);
      })
      .catch(() => {
        if (!active) return;
        setJobs([]);
        setMeta(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sortBy, searchQuery, provinceId, regencyId, categoryId, selectedTypeIds, page]);

  const toggleTypeId = (id: number) => {
    setPage(1);
    setSelectedTypeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // UI state sementara (belum terkoneksi ke database)
  const toggleSave = (id: number) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyClick = (job: Recruitment) => {
    const slug = job.slug || String(job.id);
    if (!user) {
      router.push(`/login?tab=candidate&redirect=/jobs/${slug}/apply`);
      return;
    }
    if (user.role === "candidate") {
      router.push(`/jobs/${slug}/apply`);
    } else {
      router.push(`/jobs/${slug}`);
    }
  };

  const getJobUrl = (job: Recruitment) => {
    const slug = job.slug || String(job.id);
    if (typeof window === "undefined") return `/jobs/${slug}`;
    return `${window.location.origin}/jobs/${slug}`;
  };

  const handleOpenShare = async (job: Recruitment) => {
    setCopied(false);
    const url = getJobUrl(job);
    const text = `Lowongan ${toTitleCase(job.title)} di ${job.company_name}`;

    if (
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function" &&
      window.matchMedia("(max-width: 768px)").matches
    ) {
      try {
        await navigator.share({ title: job.title, text, url });
        return;
      } catch {
        // Jika dibatalkan atau gagal, tetap buka modal
      }
    }

    setShareJob(job);
  };

  const handleCopyLink = async () => {
    if (!shareJob) return;
    const url = getJobUrl(shareJob);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getCompanyLogoSrc = (job: Recruitment) => {
    const j = job as any;
    const raw =
      j.company_logo_path ||
      j.companyLogoPath ||
      j.company_logo_url ||
      j.company_logo ||
      j.logo_path ||
      j.logoPath ||
      j.logo_url ||
      j.company?.logo_path ||
      j.company?.logoPath ||
      j.company?.logo_url ||
      "";
    return resolveFileUrl(raw);
  };

  const hasActiveFilter = Boolean(
    searchInput.trim() ||
      provinceId ||
      regencyId ||
      categoryId ||
      selectedTypeIds.length > 0 ||
      sortBy !== "all"
  );

  const resetFilters = () => {
    setSearchInput("");
    setSearchQuery("");
    setProvinceId("");
    setRegencyId("");
    setCategoryId("");
    setSelectedTypeIds([]);
    setSortBy("all");
    setPage(1);
  };

  const canApply = !user || user.role === "candidate";

  const shareUrl = shareJob ? getJobUrl(shareJob) : "";
  const shareText = shareJob
    ? [
        `*Lowongan Kerja: ${toTitleCase(shareJob.title)}*`,
        `${shareJob.company_name}`,
        ``,
        `Lokasi: ${formatLocation(shareJob)}`,
        shareJob.employment_type_name ? `Tipe: ${shareJob.employment_type_name}` : "",
        `Gaji: ${salary(shareJob.salary_min, shareJob.salary_max, shareJob.hide_salary)}`,
        ``,
        `Lihat detail & lamar di Jalurtumbuh:`,
        shareUrl,
      ]
        .filter((line, i, arr) => line !== "" || arr[i - 1] !== "")
        .join("\n")
    : "";

  const encodedShareUrl = encodeURIComponent(shareUrl);
  const encodedShareText = encodeURIComponent(shareText);
  const emailSubject = encodeURIComponent(
    shareJob ? `Lowongan ${toTitleCase(shareJob.title)} - ${shareJob.company_name}` : ""
  );
  const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&su=${emailSubject}&body=${encodedShareText}`;

  const sortTabs: { key: "all" | "recommended" | "newest"; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "recommended", label: "Rekomendasi" },
    { key: "newest", label: "Terbaru" },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-10">
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* Sidebar Filter */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:overscroll-contain">
            {/* Pencarian & Lokasi */}
            <div className="border-b border-slate-200 pb-4">
              <h3 className="text-sm font-semibold text-slate-900">Filter Lowongan Kerja</h3>

              <div className="mt-3 space-y-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Posisi, skill, perusahaan"
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  />
                </div>

                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    value={provinceId}
                    onChange={(e) => {
                      setPage(1);
                      setProvinceId(e.target.value);
                      setRegencyId("");
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-800 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="">Semua Provinsi</option>
                    {provinces.map((prov) => (
                      <option key={prov.id} value={prov.id}>
                        {prov.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <select
                    value={regencyId}
                    disabled={!provinceId}
                    onChange={(e) => {
                      setPage(1);
                      setRegencyId(e.target.value);
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-800 disabled:bg-slate-50 disabled:text-slate-400 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="">Semua Kota/Kabupaten</option>
                    {regencies.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>

                <div className="relative">
                  <select
                    value={categoryId}
                    onChange={(e) => {
                      setPage(1);
                      setCategoryId(e.target.value);
                    }}
                    className="w-full appearance-none rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-sm text-slate-800 focus:border-brand-blue focus:outline-none focus:ring-1 focus:ring-brand-blue"
                  >
                    <option value="">Semua Bidang</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            {/* Tipe Pekerjaan (langsung dari database) */}
            <div className="pt-4">
              <h3 className="text-sm font-semibold text-slate-900">Tipe Pekerjaan</h3>
              <div className="mt-3 space-y-2.5">
                {employmentTypes.length > 0 ? (
                  employmentTypes.map((type) => (
                    <label
                      key={type.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={selectedTypeIds.includes(type.id)}
                        onChange={() => toggleTypeId(type.id)}
                        className="h-4 w-4 rounded border-slate-300 text-brand-blue focus:ring-brand-blue"
                      />
                      <span>{type.name}</span>
                    </label>
                  ))
                ) : (
                  <p className="text-xs text-slate-400">Memuat tipe pekerjaan...</p>
                )}
              </div>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Filter
              </button>
            )}
          </div>
        </aside>

        {/* Baris Tab + Grid Lowongan Kerja */}
        <section className="flex-1">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {sortTabs.map((tab) => {
                const active = sortBy === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSortBy(tab.key);
                    }}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? "border-sky-500 bg-sky-50 text-sky-700"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <div
                  key={i}
                  className="h-52 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
                />
              ))}
            </div>
          ) : jobs.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
              Belum ada lowongan kerja yang sesuai dengan filter yang dipilih.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {jobs.map((job) => {
                  const jobSlug = job.slug || String(job.id);
                  const companySlug = (job as any).company_slug || String(job.company_id);
                  const logoSrc = getCompanyLogoSrc(job);
                  const isPremium =
                    job.subscription_plan === "pro" ||
                    job.subscription_plan === "enterprise";
                  const isSaved = savedIds.includes(job.id);

                  return (
                    <div
                      key={job.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        {/* Header: Logo + Posisi + Nama Perusahaan */}
                        <div className="flex items-start gap-3">
                          <Link
                            href={`/companies/${companySlug}`}
                            className="shrink-0"
                            title={`Lihat profil ${job.company_name}`}
                          >
                            <img
                              src={logoSrc || "/images/JT_icon.png"}
                              alt={job.company_name}
                              className="h-10 w-10 rounded-lg border border-slate-100 bg-white object-contain p-1"
                            />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/jobs/${jobSlug}`}
                              className="line-clamp-1 text-sm font-bold text-slate-900 hover:text-brand-blue"
                              title={job.title}
                            >
                              {toTitleCase(job.title)}
                            </Link>
                            <Link
                              href={`/companies/${companySlug}`}
                              className="mt-0.5 flex items-center gap-1 text-xs font-medium text-brand-blue hover:underline"
                            >
                              {Boolean(job.company_verified) && (
                                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              )}
                              <span className="truncate">
                                {job.company_name}
                              </span>
                            </Link>
                          </div>
                        </div>

                        {/* Info Ringkas dengan Ikon */}
                        <div className="mt-3.5 space-y-1.5 text-xs text-slate-600">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {formatLocation(job)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">
                              {[job.employment_type_name, job.min_experience]
                                .filter(Boolean)
                                .join(" • ") || "-"}
                            </span>
                          </div>

                          {job.category_name && (
                            <div className="flex items-center gap-2">
                              <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <span className="truncate text-slate-500">
                                {job.category_name}
                              </span>
                            </div>
                          )}
                        </div>

                        {isPremium && (
                          <div className="mt-2.5">
                            <span className="inline-block rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-semibold text-orange-600">
                              Perusahaan Premium
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Footer: Gaji + Ikon Simpan/Share + Tombol Detail & Lamar Cepat */}
                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-slate-800">
                            {salary(
                              job.salary_min,
                              job.salary_max,
                              job.hide_salary,
                            )}
                          </p>

                          <div className="flex shrink-0 items-center gap-2">
                            {user && (
                              <button
                                type="button"
                                onClick={() => toggleSave(job.id)}
                                aria-label="Simpan lowongan"
                                title={
                                  isSaved
                                    ? "Hapus dari simpanan"
                                    : "Simpan lowongan"
                                }
                                className="rounded-md p-1 text-brand-blue transition hover:bg-blue-50"
                              >
                                <Bookmark
                                  className="h-4 w-4"
                                  fill={isSaved ? "currentColor" : "none"}
                                />
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleOpenShare(job)}
                              aria-label="Bagikan lowongan"
                              title="Bagikan lowongan"
                              className="rounded-md p-1 text-brand-blue transition hover:bg-blue-50"
                            >
                              <Share2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <Link
                            href={`/jobs/${jobSlug}`}
                            className={`inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-brand-blue transition hover:bg-blue-100 ${
                              canApply ? "flex-1" : "w-full"
                            }`}
                          >
                            Detail
                          </Link>

                          {canApply && (
                            <button
                              type="button"
                              onClick={() => handleApplyClick(job)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Lamar Cepat
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {meta && meta.totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  <span className="text-xs text-slate-600">
                    Halaman {meta.page} dari {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
                  >
                    Berikutnya
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Modal Bagikan Lowongan */}
      {shareJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          onClick={() => setShareJob(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-slate-900">Bagikan Lowongan</h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {toTitleCase(shareJob.title)} · {shareJob.company_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShareJob(null)}
                aria-label="Tutup"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ikon Platform Share */}
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <a
                href={`https://wa.me/?text=${encodedShareText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-1.5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white transition group-hover:scale-105 group-hover:bg-emerald-600">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2zm5.79 14.12c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
                  </svg>
                </span>
                <span className="text-[11px] font-medium text-slate-600">WhatsApp</span>
              </a>

              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedShareUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-1.5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0A66C2] text-white transition group-hover:scale-105 group-hover:brightness-95">
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current">
                    <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                  </svg>
                </span>
                <span className="text-[11px] font-medium text-slate-600">LinkedIn</span>
              </a>

              <a
                href={gmailHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col items-center gap-1.5"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-red-500 text-white transition group-hover:scale-105 group-hover:bg-red-600">
                  <Mail className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-medium text-slate-600">Gmail</span>
              </a>
            </div>

            {/* Salin Tautan */}
            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Salin tautan
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    copied
                      ? "bg-emerald-600 text-white"
                      : "bg-brand-blue text-white hover:bg-blue-700"
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Tersalin
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Salin
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}