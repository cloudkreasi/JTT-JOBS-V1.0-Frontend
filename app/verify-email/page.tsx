'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, Clock, Loader2, XCircle } from 'lucide-react';
import { apiUpload, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { userInfo } from 'os';

function dataUrlToFile(dataUrl: string, filename: string, mimeType: string): File {
  const arr = dataUrl.split(',');
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mimeType });
}

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { verifyEmailToken } = useAuth();

  const [status, setStatus] = useState<'loading' | 'success' | 'pending_company' | 'error'>('loading');
  const [message, setMessage] = useState('Sedang memverifikasi email Anda...');
  const executedRef = useRef(false);

  useEffect(() => {
    if (executedRef.current) return;
    executedRef.current = true;

    if (!token) {
      setStatus('error');
      setMessage('Tautan verifikasi tidak lengkap atau token tidak ditemukan.');
      return;
    }

    verifyEmailToken(token)
      .then(async (user) => {
        if (user.role === 'company') {
          const companyId = user.companies?.[0]?.companyId;
          const pendingRaw = localStorage.getItem('pending_company_docs');
          if (companyId && pendingRaw) {
            try {
              const parsed = JSON.parse(pendingRaw);
              const fd = new FormData();
              if (parsed.npwp) {
                fd.append('npwp_file', dataUrlToFile(parsed.npwp.dataUrl, parsed.npwp.name, parsed.npwp.type));
              }
              if (parsed.nib) {
                fd.append('nib_file', dataUrlToFile(parsed.nib.dataUrl, parsed.nib.name, parsed.nib.type));
              }
              await apiUpload(`/companies/${companyId}/documents`, fd);
            } catch {
              // Abaikan jika gagal upload otomatis
            } finally {
              localStorage.removeItem('pending_company_docs');
            }
          }

          const isVerifiedCompany = user.companies?.some((c) => c.isVerified);
          if (!isVerifiedCompany) {
            setStatus('pending_company');
            setMessage(
              'Email perusahaan Anda berhasil diverifikasi! Saat ini akun perusahaan Anda berstatus Pending dan sedang menunggu persetujuan Admin sebelum dapat digunakan.'
            );
            setTimeout(() => {
              router.push('/dashboard');
            }, 2500);
            return;
          }
        }

        setStatus('success');
        setMessage('Email berhasil diverifikasi! Mengarahkan ke halaman akun Anda...');
        setTimeout(() => {
          if (user.role === 'company') {
            router.push('/dashboard');
          } else {
            router.push('/profile');
          }
        }, 1500);
      })
      .catch((e) => {
        setStatus('error');
        setMessage(errMsg(e));
      });
  }, [token, verifyEmailToken, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="card text-center">
        {status === 'loading' && (
          <>
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-brand-blue" />
            <h1 className="mt-4 text-lg font-extrabold text-brand-dark">Memverifikasi Email</h1>
            <p className="mt-2 text-xs text-slate-500">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h1 className="mt-4 text-lg font-extrabold text-brand-dark">Verifikasi Berhasil!</h1>
            <p className="mt-2 text-xs text-slate-600">{message}</p>
          </>
        )}

        {status === 'pending_company' && (
          <>
            <Clock className="mx-auto h-12 w-12 text-amber-500" />
            <h1 className="mt-4 text-lg font-extrabold text-brand-dark">Email Terverifikasi — Menunggu Persetujuan Admin</h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{message}</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-12 w-12 text-red-600" />
            <h1 className="mt-4 text-lg font-extrabold text-brand-dark">Verifikasi Gagal</h1>
            <p className="mt-2 text-xs text-red-600">{message}</p>
            <div className="mt-6">
              <Link href="/login" className="btn inline-flex">
                Kembali ke Halaman Login
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16 text-center text-xs text-slate-500">
          Memuat halaman verifikasi...
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}