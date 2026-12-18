'use client';
import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, LogIn, User } from 'lucide-react';
import { errMsg } from '@/lib/api';
import { homeFor, useAuth } from '@/lib/auth';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCompany = searchParams.get('tab') === 'company';
  const redirect = searchParams.get('redirect');

  const { login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password, 'public');

      if (isCompany && user.role !== 'company') {
        logout();
        setError(
          'Email ini terdaftar sebagai akun Kandidat. Silakan masuk melalui halaman "Masuk / Daftar" di menu atas.'
        );
        return;
      }

      if (!isCompany && user.role !== 'candidate') {
        logout();
        setError(
          'Email ini terdaftar sebagai akun Perusahaan. Silakan masuk melalui halaman "Untuk Perusahaan".'
        );
        return;
      }

      if (redirect && user.role === 'candidate') {
        router.push(redirect);
      } else {
        router.push(homeFor(user.role));
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[400px] px-4 py-6">
      <div className="card p-5 sm:p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-light px-2.5 py-0.5 text-[11px] font-bold text-brand-blue">
          {isCompany ? (
            <>
              <Building2 className="h-3.5 w-3.5" /> Portal Perusahaan
            </>
          ) : (
            <>
              <User className="h-3.5 w-3.5" /> Portal Kandidat
            </>
          )}
        </div>

        <div className="mt-2.5">
          <h1 className="text-lg font-extrabold text-brand-dark">
            {isCompany ? 'Masuk Akun Perusahaan' : 'Masuk Sebagai Kandidat'}
          </h1>
          <p className="mt-0.5 text-xs leading-snug text-slate-500">
            {isCompany
              ? 'Kelola profil perusahaan, legalitas, dan lowongan rekrutmen.'
              : 'Kelola CV, profil, dan pantau status lamaran kerjamu.'}
          </p>
        </div>

        {error && <div className="alert-error mt-3 py-2 text-xs">{error}</div>}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label className="label mb-1 text-[11px]">Email</label>
            <input
              type="email"
              className="input h-9 px-3 py-1.5 text-xs"
              placeholder={isCompany ? 'hr@perusahaan.com' : 'nama@email.com'}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label mb-1 text-[11px]">Password</label>
            <input
              type="password"
              className="input h-9 px-3 py-1.5 text-xs"
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="mt-1 text-right">
              <Link
                href="/forgot-password"
                className="text-[11px] font-semibold text-brand-blue hover:underline"
              >
                Lupa password?
              </Link>
            </div>
          </div>

          <button type="submit" className="btn h-9 w-full py-1.5 text-xs" disabled={loading}>
            <LogIn className="mr-1.5 h-3.5 w-3.5" />
            {loading ? 'Memproses...' : 'Masuk Sekarang'}
          </button>
        </form>

        <div className="mt-4 border-t border-slate-100 pt-3 text-center text-xs text-slate-600">
          {isCompany ? (
            <p>
              Perusahaan belum terdaftar?{' '}
              <Link
                href="/register-company"
                className="font-bold text-brand-blue hover:underline"
              >
                Daftarkan Perusahaan
              </Link>
            </p>
          ) : (
            <p>
              Belum punya akun kandidat?{' '}
              <Link
                href="/register"
                className="font-bold text-brand-blue hover:underline"
              >
                Daftar Kandidat
              </Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-xs text-slate-500">Memuat...</div>}>
      <LoginContent />
    </Suspense>
  );
}