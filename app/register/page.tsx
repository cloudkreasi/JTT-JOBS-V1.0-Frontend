'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, MailCheck, RefreshCw, UserPlus } from 'lucide-react';
import { errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';

export default function RegisterCandidatePage() {
  const { registerCandidate, resendVerification } = useAuth();

  const [step, setStep] = useState<'register' | 'sent'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const RequiredStar = () => <span className="ml-0.5 font-bold text-red-600">*</span>;

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setInfo('');
    try {
      const res = await registerCandidate({ name, email, password });
      setEmail(res.email);
      setStep('sent');
      setCooldown(60);
      setInfo(res.message);
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setError('');
    setInfo('');
    try {
      const res = await resendVerification(email);
      setInfo(res.message);
      setCooldown(60);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="card">
        {step === 'register' ? (
          <>
            <h1 className="text-xl font-extrabold text-brand-dark">Daftar Akun Kandidat</h1>
            <p className="mt-1 text-xs text-slate-500">
              Buat akun pencari kerja dan lengkapi profil serta CV kamu
            </p>

            {error && <div className="alert-error mt-4">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label className="label">
                  Nama Lengkap <RequiredStar />
                </label>
                <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className="label">
                  Email <RequiredStar />
                </label>
                <input
                  type="email"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="label">
                  Password (min. 8 karakter) <RequiredStar />
                </label>
                <input
                  type="password"
                  minLength={8}
                  className="input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn w-full" disabled={loading}>
                <UserPlus className="mr-2 h-4 w-4" />
                {loading ? 'Mendaftarkan...' : 'Daftar Akun'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              Sudah punya akun?{' '}
              <Link href="/login?tab=candidate" className="font-bold text-brand-blue hover:underline">
                Login Kandidat
              </Link>
            </p>
          </>
        ) : (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
              <MailCheck className="h-6 w-6" />
            </div>

            <h1 className="mt-4 text-xl font-extrabold text-brand-dark">Cek Kotak Masuk Email Anda</h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Kami telah mengirimkan tautan verifikasi ke{' '}
              <span className="font-bold text-slate-800">{email}</span>. Silakan buka email tersebut dan klik tombol{' '}
              <span className="font-semibold text-brand-blue">Verifikasi Email Sekarang</span>.
            </p>

            {error && <div className="alert-error mt-4 text-left">{error}</div>}
            {info && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {info}
              </div>
            )}

            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0}
                className="btn w-full disabled:opacity-50"
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                {cooldown > 0 ? `Kirim Ulang dalam ${cooldown} detik` : 'Kirim Ulang Email Verifikasi'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('register');
                  setError('');
                  setInfo('');
                }}
                className="inline-flex items-center text-xs font-medium text-slate-500 hover:text-brand-blue"
              >
                <ArrowLeft className="mr-1 h-3.5 w-3.5" />
                Gunakan alamat email lain
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}