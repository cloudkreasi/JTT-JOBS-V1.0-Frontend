"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, Building2, ShieldCheck } from "lucide-react";
import { api, FILE_BASE, qs } from "@/lib/api";
import { Company, Meta } from "@/lib/types";

function resolveFileUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${FILE_BASE.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

function formatCompanyLocation(company: Company): string {
  const parts = [company.regency_name, company.province_name, "Indonesia"].filter(Boolean);
  return parts.join(", ");
}

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const query = qs({ page, limit: 12 });

    api<{ data: Company[]; meta: Meta }>(`/companies/public${query}`)
      .then((res) => {
        if (!active) return;
        setCompanies(res.data ?? []);
        setMeta(res.meta ?? null);
      })
      .catch(() => {
        if (!active) return;
        setCompanies([]);
        setMeta(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page]);

  return (
    <main className="mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 lg:px-10">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900">Daftar Perusahaan</h1>
        <p className="mt-1 text-sm text-slate-500">
          Temukan perusahaan terverifikasi yang sedang membuka lowongan kerja.
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-lg border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      ) : companies.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Belum ada data perusahaan terverifikasi.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => {
              const logoSrc = resolveFileUrl(company.logo_path);
              const detailHref = `/companies/${company.slug || company.id}`;
              const openCount = company.open_recruitments ?? 0;

              return (
                <Link
                  key={company.id}
                  href={detailHref}
                  className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <img
                        src={logoSrc || "/images/JT_icon.png"}
                        alt={company.name}
                        className="h-12 w-12 shrink-0 rounded border border-slate-100 bg-white object-contain p-0.5"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 font-semibold text-slate-900 group-hover:text-brand-blue">
                          {Boolean(company.is_verified) && (
                            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                          )}
                          <span className="truncate">{company.name}</span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {formatCompanyLocation(company)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 text-xs text-slate-700">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="truncate font-semibold text-slate-900">
                          {company.industry || "Industri lainnya"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="font-medium text-brand-blue group-hover:underline">
                          {openCount} lowongan
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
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
    </main>
  );
}