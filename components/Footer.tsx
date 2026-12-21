"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth";
import {
  User,
  Briefcase,
  Layers,
  Shield,
  ArrowRight,
  Instagram,
  Linkedin,
  Youtube,
} from "lucide-react";

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default function Footer() {
  const pathname = usePathname();
  const { user } = useAuth();

  // Tampilkan footer ringkas (bawahnya saja) untuk Perusahaan, Admin, dan Super Admin
  const isCompactFooter =
    pathname?.startsWith("/company") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/super-admin") ||
    pathname?.startsWith("/superadmin") ||
    user?.role === "company" ||
    user?.role === "admin" ||
    user?.role === "super_admin";

  return (
    <footer
      className={`relative w-full overflow-hidden border-t border-slate-200/80 bg-white text-slate-600 ${
        isCompactFooter ? "py-6" : "pt-14 pb-8"
      }`}
    >
      {/* Dekorasi gradasi halus di bagian bawah */}
      {!isCompactFooter && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-blue-50/90 via-blue-50/30 to-transparent"
        />
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
        {!isCompactFooter && (
          <>
            {/* Bagian Atas: Brand | 4 Kolom Link | Card CTA */}
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-0">
              {/* Kolom Brand & Deskripsi */}
              <div className="lg:col-span-3 lg:pr-8">
                <div className="inline-flex cursor-default items-center gap-2">
                  <Image
                    src="/images/JT_icon.png"
                    alt="Logo JalurTumbuh"
                    width={38}
                    height={38}
                    className="h-9 w-9 object-contain"
                  />
                  <span className="text-2xl font-extrabold tracking-tight text-[#0A2540]">
                    Jalurtumbuh
                  </span>
                </div>

                <h2 className="mt-5 text-xl leading-snug font-extrabold text-slate-900">
                  Temukan Peluang.
                  <br />
                  Kembangkan Potensi.
                  <br />
                  <span className="text-blue-600">Tumbuh Bersama.</span>
                </h2>

                <p className="mt-4 text-justify text-xs leading-relaxed text-slate-500">
                  JalurTumbuh secara resmi diluncurkan pada tahun 2026 di
                  Jakarta, hadir sebagai platform karier dan rekrutmen yang
                  menghubungkan talenta dengan peluang, serta perusahaan dengan
                  sumber daya manusia berkualitas. Kami percaya setiap individu
                  memiliki potensi untuk berkembang dan setiap perusahaan
                  membutuhkan talenta yang tepat untuk bertumbuh.
                </p>
              </div>

              {/* 4 Kolom Navigasi dengan garis pemisah tipis kiri-kanan */}
              <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 lg:col-span-6 lg:border-x lg:border-slate-200/70 lg:px-6">
                {/* Untuk Pencari Kerja */}
                <div>
                  <div className="mb-4 flex min-h-[40px] items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <User className="h-4 w-4" />
                    </span>
                    <h3 className="text-xs leading-tight font-bold text-slate-900">
                      Untuk Pencari
                      <br />
                      Kerja
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs leading-relaxed text-slate-500">
                    <li className="cursor-default whitespace-nowrap select-none">
                      Cari Lowongan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Jelajahi Perusahaan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Kategori Pekerjaan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Buat Profil &amp; CV
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Tips Karier
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Pusat Bantuan
                    </li>
                  </ul>
                </div>

                {/* Untuk Perusahaan */}
                <div>
                  <div className="mb-4 flex min-h-[40px] items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <h3 className="text-xs leading-tight font-bold text-slate-900">
                      Untuk
                      <br />
                      Perusahaan
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs leading-relaxed text-slate-500">
                    <li className="cursor-default whitespace-nowrap select-none">
                      Pasang Lowongan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Cari Kandidat
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Paket &amp; Harga
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Layanan Enterprise
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Hubungi Sales
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Panduan Perusahaan
                    </li>
                  </ul>
                </div>

                {/* Jelajahi JalurTumbuh */}
                <div>
                  <div className="mb-4 flex min-h-[40px] items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Layers className="h-4 w-4" />
                    </span>
                    <h3 className="text-xs leading-tight font-bold text-slate-900">
                      Jelajahi
                      <br />
                      JalurTumbuh
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs leading-relaxed text-slate-500">
                    <li className="cursor-default whitespace-nowrap select-none">
                      Tentang Kami
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      JalurTumbuh Akademi
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Artikel &amp; Insight
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Karier di JalurTumbuh
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Kemitraan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Kontak
                    </li>
                  </ul>
                </div>

                {/* Informasi & Legal */}
                <div>
                  <div className="mb-4 flex min-h-[40px] items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                      <Shield className="h-4 w-4" />
                    </span>
                    <h3 className="text-xs leading-tight font-bold text-slate-900">
                      Informasi
                      <br />
                      &amp; Legal
                    </h3>
                  </div>
                  <ul className="space-y-2.5 text-xs leading-relaxed text-slate-500">
                    <li className="cursor-default whitespace-nowrap select-none">
                      Kebijakan Privasi
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Syarat &amp; Ketentuan
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Kebijakan Cookie
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Keamanan Data
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Pedoman Komunitas
                    </li>
                    <li className="cursor-default whitespace-nowrap select-none">
                      Pusat Bantuan
                    </li>
                  </ul>
                </div>
              </div>

              {/* Card CTA Kanan */}
              <div className="lg:col-span-3 lg:pl-8">
                <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50/90 via-sky-50/70 to-indigo-50/60 p-6">
                  <h3 className="text-lg leading-snug font-extrabold text-slate-900">
                    Temukan Talenta Terbaik untuk Bisnis Anda
                  </h3>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                    Publikasikan lowongan dan rekrut kandidat berkualitas
                    bersama JalurTumbuh.
                  </p>

                  <Link
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
                    href="/login?tab=company"
                  >
                    Mulai Rekrutmen Sekarang
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Garis Pemisah */}
            <div className="my-8 border-t border-slate-200/80" />
          </>
        )}

        {/* Bagian Bawah: Copyright & Social Media */}
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold text-slate-900">
              PT Jalur Tumbuh Talenta
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              © 2026 JalurTumbuh. All Rights Reserved.
            </p>
          </div>

          {/* Ikon Sosial Media (Formal SVG, sementara non-aktif) */}
          <div className="flex items-center gap-2">
            <span
              aria-label="Instagram"
              className="flex h-8 w-8 cursor-default items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
            >
              <Instagram className="h-4 w-4" />
            </span>
            <span
              aria-label="LinkedIn"
              className="flex h-8 w-8 cursor-default items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
            >
              <Linkedin className="h-4 w-4" />
            </span>
            <span
              aria-label="YouTube"
              className="flex h-8 w-8 cursor-default items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
            >
              <Youtube className="h-4 w-4" />
            </span>
            <span
              aria-label="TikTok"
              className="flex h-8 w-8 cursor-default items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
            >
              <TikTokIcon className="h-3.5 w-3.5" />
            </span>
            <span
              aria-label="X"
              className="flex h-8 w-8 cursor-default items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600"
            >
              <XIcon className="h-3.5 w-3.5" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
