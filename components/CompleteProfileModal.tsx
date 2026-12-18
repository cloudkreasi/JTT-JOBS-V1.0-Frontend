'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, X } from 'lucide-react';
import { api } from '@/lib/api';
import { FullCandidateData } from '@/lib/types';

const DISMISS_KEY = 'jt_hide_complete_profile_modal';

export default function CompleteProfileModal() {
  const [open, setOpen] = useState(false);
  const [completion, setCompletion] = useState(0);

  useEffect(() => {
    // Jika kandidat sudah klik X di sesi ini, jangan tampilkan lagi
    if (typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1') {
      return;
    }

    // Cek token / role dari localStorage (sesuaikan key token jika berbeda di project kamu)
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('token') || localStorage.getItem('jt_token')
        : null;
    if (!token) return;

    let mounted = true;
    api<{ data: FullCandidateData }>('/candidate/profile')
      .then((res) => {
        if (!mounted) return;
        const score = res.data?.completion ?? 0;
        setCompletion(score);
        if (score < 100) {
          setOpen(true);
        }
      })
      .catch(() => {
        // Abaikan jika bukan kandidat / belum login
      });

    return () => {
      mounted = false;
    };
  }, []);

  const handleClose = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem(DISMISS_KEY, '1');
    }
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-slate-100 bg-white p-6 text-center shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Tombol X */}
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label="Tutup pop-up"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Ikon */}
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-500">
          <AlertCircle className="h-8 w-8" />
        </div>

        {/* Teks */}
        <h3 className="mt-4 text-lg font-extrabold text-brand-dark">
          Profil Kamu Belum Lengkap
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          Kelengkapan profilmu saat ini masih{' '}
          <span className="font-bold text-brand-blue">{completion}%</span>. Yuk
          lengkapi data diri, pendidikan, keahlian, dan CV agar peluang diterima
          perusahaan makin besar!
        </p>

        {/* Mini Progress Bar */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3 text-left">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">Kelengkapan Profil</span>
            <span className="font-bold text-brand-blue">{completion}%</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-brand-blue transition-all duration-300"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        {/* Tombol Aksi */}
        <div className="mt-5">
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="btn w-full justify-center gap-1.5 text-xs font-semibold"
          >
            Lengkapi Sekarang
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}