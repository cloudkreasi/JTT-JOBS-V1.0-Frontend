"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  FileText,
  Pencil,
  Send,
  X,
} from "lucide-react";
import { api, errMsg, openProtectedFile } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { FullCandidateData, Recruitment } from "@/lib/types";

export default function ApplyJobPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { user } = useAuth();

  const [job, setJob] = useState<Recruitment | null>(null);
  const [profile, setProfile] = useState<FullCandidateData | null>(null);
  const [coverLetter, setCoverLetter] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showIncompleteModal, setShowIncompleteModal] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let active = true;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const [jobRes, profRes] = await Promise.all([
          api<{ data: Recruitment }>(`/recruitments/${slug}`),
          api<{ data: FullCandidateData }>("/candidate/profile"),
        ]);
        if (!active) return;
        setJob(jobRes.data);
        setProfile(profRes.data);
      } catch (e) {
        if (!active) return;
        setError(errMsg(e));
      } finally {
        if (active) setLoading(false);
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;
    setError("");

    const completionScore = profile?.completion ?? 0;
    if (completionScore < 100) {
      setShowIncompleteModal(true);
      return;
    }

    setSubmitting(true);
    try {
      await api(`/applications/apply/${job.id}`, {
        method: "POST",
        body: { coverLetter },
      });
      router.push("/applications?success=1");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenCv = async (cvPath: string) => {
    setError("");
    try {
      await openProtectedFile(cvPath);
    } catch (err) {
      setError(errMsg(err));
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="alert-error">{error || "Lowongan tidak ditemukan."}</div>
        <Link
          href="/jobs"
          className="btn-outline mt-4 inline-flex items-center gap-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Daftar Lowongan</span>
        </Link>
      </div>
    );
  }

  const p = profile?.profile as any;
  const completion = profile?.completion ?? 0;
  const expCount = profile?.experiences?.length ?? 0;
  const cvPath = p?.cv_path || "";
  const locationText = job.regency_name
    ? `${job.regency_name}, ${job.province_name}`
    : job.province_name;

  return (
    <div className="min-h-screen bg-[#F8FAFC] py-8">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/jobs" className="font-medium transition hover:text-brand-blue">
            Lowongan
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <Link
            href={`/jobs/${slug}`}
            className="max-w-[220px] truncate font-medium transition hover:text-brand-blue"
            title={job.title}
          >
            {job.title}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="font-semibold text-slate-800">Lamar</span>
        </nav>

        {/* Header Lowongan */}
        <div className="mt-5 rounded-2xl border border-blue-100 bg-gradient-to-r from-[#F0F7FF] to-white p-6 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-brand-blue">
            Konfirmasi Lamaran Kerja
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            {job.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {job.company_name} · {locationText} ({job.employment_type_name})
          </p>
        </div>

        {error && <div className="alert-error mt-5">{error}</div>}

        {/* Data Profil & CV */}
        <div className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Data Profil & CV yang Akan Dikirim
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Kelengkapan profil kamu saat ini:{" "}
                <span className="font-bold text-brand-blue">{completion}%</span>
              </p>
            </div>
            <Link
              href={`/profile?returnTo=/jobs/${slug}/apply`}
              className="btn-outline gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <Pencil className="h-3.5 w-3.5" /> Update Data Profil / CV
            </Link>
          </div>

          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-blue transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>

          <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <span className="text-xs text-slate-400">Nama Lengkap</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                {user?.name || p?.full_name || "-"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Email & No. HP</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                {user?.email || "-"} · {p?.phone || "-"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Pendidikan Terakhir</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                {p?.education_level || p?.institution
                  ? `${p?.education_level || ""}${p?.education_level && p?.institution ? " - " : ""}${p?.institution || ""}${p?.major ? ` (${p.major})` : ""}`
                  : "-"}
              </p>
            </div>
            <div>
              <span className="text-xs text-slate-400">Pengalaman Kerja</span>
              <p className="mt-0.5 font-semibold text-slate-800">
                {expCount} riwayat pengalaman
              </p>
            </div>
          </div>

          <div className="mt-4">
            <span className="text-xs text-slate-400">File CV Terlampir</span>
            <div className="mt-1">
              {cvPath ? (
                <button
                  type="button"
                  onClick={() => handleOpenCv(cvPath)}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:underline"
                >
                  <FileText className="h-4 w-4" /> Lihat / Unduh CV Saat Ini
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                </button>
              ) : (
                <p className="text-xs font-medium text-rose-500">
                  Belum ada file CV yang diunggah.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Form Catatan / Cover Letter & Submit */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
        >
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Catatan / Cover Letter Singkat (Opsional)
          </label>
          <textarea
            rows={4}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-white p-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-brand-blue focus:ring-2 focus:ring-blue-100"
            placeholder="Tuliskan alasan singkat mengapa kamu cocok untuk posisi ini..."
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
          />

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="btn gap-2 rounded-xl px-6 py-2.5 text-sm font-semibold"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Mengirim..." : "Kirim Lamaran"}
            </button>
          </div>
        </form>
      </div>

      {/* POP-UP PROFIL HARUS LENGKAP 100% */}
      {showIncompleteModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setShowIncompleteModal(false)}
        >
          <div
            className="relative w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIncompleteModal(false)}
              className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label="Tutup pop-up"
            >
              <X className="h-5 w-5" />
            </button>

            <h3 className="mt-2 text-lg font-extrabold text-brand-dark">
              Profil Harus Lengkap 100%
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
              Kelengkapan profil kamu saat ini masih{" "}
              <span className="font-bold text-brand-blue">{completion}%</span>.
              Kamu harus melengkapi profil hingga 100% terlebih dahulu sebelum
              dapat melamar lowongan ini.
            </p>

            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-left">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-500">
                  Kelengkapan Profil
                </span>
                <span className="font-bold text-brand-blue">{completion}%</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-brand-blue transition-all duration-300"
                  style={{ width: `${completion}%` }}
                />
              </div>
            </div>

            <div className="mt-5">
              <Link
                href={`/profile?returnTo=/jobs/${slug}/apply`}
                onClick={() => setShowIncompleteModal(false)}
                className="btn w-full justify-center gap-1.5 text-xs font-semibold"
              >
                Lengkapi Sekarang
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}