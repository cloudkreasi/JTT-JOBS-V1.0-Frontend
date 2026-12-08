'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Building2, Clock, FileText, MailCheck, RefreshCw, Trash2, Upload } from 'lucide-react';
import { errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import RegionSelect, { emptyRegion, RegionValue } from '@/components/RegionSelect';

function formatNpwpInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);

  if (digits.length > 15) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 8)}.${digits.slice(8, 12)}.${digits.slice(12, 16)}`;
  }

  let formatted = '';
  if (digits.length > 0) formatted += digits.slice(0, 2);
  if (digits.length > 2) formatted += '.' + digits.slice(2, 5);
  if (digits.length > 5) formatted += '.' + digits.slice(5, 8);
  if (digits.length > 8) formatted += '.' + digits.slice(8, 9);
  if (digits.length > 9) formatted += '-' + digits.slice(9, 12);
  if (digits.length > 12) formatted += '.' + digits.slice(12, 15);
  return formatted;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

export default function RegisterCompanyPage() {
  const { registerCompany, resendVerification } = useAuth();

  const [step, setStep] = useState<'register' | 'sent'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('');
  const [npwp, setNpwp] = useState('');
  const [nib, setNib] = useState('');
  const [npwpFile, setNpwpFile] = useState<File | null>(null);
  const [nibFile, setNibFile] = useState<File | null>(null);
  const [region, setRegion] = useState<RegionValue>(emptyRegion);
  const [detailAddress, setDetailAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const RequiredStar = () => <span className="ml-0.5 font-bold text-red-600">*</span>;

  const handleNpwpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNpwp(formatNpwpInput(e.target.value));
  };

  const handleNibChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 13);
    setNib(digitsOnly);
  };

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: File | null) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME.includes(file.type)) {
      setError(`Format dokumen ${label} harus PDF atau JPG/PNG.`);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError(`Ukuran file ${label} maksimal 5MB.`);
      e.target.value = '';
      return;
    }

    setError('');
    setter(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');

    const npwpDigits = npwp.replace(/\D/g, '');
    if (npwpDigits.length !== 15 && npwpDigits.length !== 16) {
      setError('Nomor NPWP perusahaan wajib diisi dengan 15 digit atau 16 digit.');
      return;
    }

    if (nib.length !== 13) {
      setError('Nomor Induk Berusaha (NIB) wajib diisi tepat 13 digit angka.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerCompany({
        name,
        email,
        password,
        companyName,
        industry: industry || undefined,
        npwp,
        nib,
        provinceId: region.provinceId || undefined,
        regencyId: region.regencyId || undefined,
        districtId: region.districtId || undefined,
        villageId: region.villageId || undefined,
        detailAddress: detailAddress || undefined,
        phone: phone || undefined,
        website: website || undefined,
        description: description || undefined,
      });

      if (npwpFile || nibFile) {
        const pendingDocs: Record<string, { name: string; type: string; dataUrl: string }> = {};
        if (npwpFile) {
          pendingDocs.npwp = {
            name: npwpFile.name,
            type: npwpFile.type,
            dataUrl: await fileToDataUrl(npwpFile),
          };
        }
        if (nibFile) {
          pendingDocs.nib = {
            name: nibFile.name,
            type: nibFile.type,
            dataUrl: await fileToDataUrl(nibFile),
          };
        }
        localStorage.setItem('pending_company_docs', JSON.stringify(pendingDocs));
      } else {
        localStorage.removeItem('pending_company_docs');
      }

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

  const npwpDigitCount = npwp.replace(/\D/g, '').length;

  return (
    <div className={`mx-auto px-4 py-10 ${step === 'sent' ? 'max-w-md' : 'max-w-2xl'}`}>
      <div className="card">
        {step === 'register' ? (
          <>
            <h1 className="text-xl font-extrabold text-brand-dark">Pendaftaran Akun Perusahaan</h1>
            <p className="mt-1 text-xs text-slate-500">
              Lengkapi identitas perusahaan beserta NPWP dan NIB. Setelah verifikasi email, akun akan ditinjau oleh Admin terlebih dahulu. Kolom bertanda{' '}
              <span className="font-bold text-red-600">*</span> wajib diisi.
            </p>

            {error && <div className="alert-error mt-4">{error}</div>}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">
                    Nama PIC / HRD <RequiredStar />
                  </label>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label className="label">
                    Email Login Perusahaan <RequiredStar />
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
                <div>
                  <label className="label">
                    Nama Perusahaan (PT / CV) <RequiredStar />
                  </label>
                  <input
                    className="input"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="label">
                      NPWP Perusahaan <RequiredStar />
                    </label>
                    <span className="text-[11px] text-slate-400">{npwpDigitCount}/15–16 digit</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    className="input"
                    placeholder="00.000.000.0-000.000"
                    value={npwp}
                    onChange={handleNpwpChange}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="label">
                      NIB (Nomor Induk Berusaha) <RequiredStar />
                    </label>
                    <span className="text-[11px] text-slate-400">{nib.length}/13 digit</span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={13}
                    className="input"
                    placeholder="13 digit angka NIB"
                    value={nib}
                    onChange={handleNibChange}
                    required
                  />
                </div>

                <div>
                  <label className="label">Upload Dokumen NPWP (PDF / JPG)</label>
                  {npwpFile ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2 text-emerald-800">
                        <FileText className="h-4 w-4 shrink-0" />
                        <span className="truncate font-medium">{npwpFile.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNpwpFile(null)}
                        className="ml-2 shrink-0 text-red-600 hover:text-red-700"
                        title="Hapus file NPWP"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 transition hover:border-brand-blue hover:bg-slate-100/70">
                      <Upload className="h-4 w-4 text-brand-blue" />
                      <span>Pilih file NPWP (maks. 5MB)</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        onChange={(e) => handleFileChange(e, setNpwpFile, 'NPWP')}
                      />
                    </label>
                  )}
                </div>

                <div>
                  <label className="label">Upload Dokumen NIB (PDF / JPG)</label>
                  {nibFile ? (
                    <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3 py-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2 text-emerald-800">
                        <FileText className="h-4 w-4 shrink-0" />
                        <span className="truncate font-medium">{nibFile.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNibFile(null)}
                        className="ml-2 shrink-0 text-red-600 hover:text-red-700"
                        title="Hapus file NIB"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 transition hover:border-brand-blue hover:bg-slate-100/70">
                      <Upload className="h-4 w-4 text-brand-blue" />
                      <span>Pilih file NIB (maks. 5MB)</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                        className="hidden"
                        onChange={(e) => handleFileChange(e, setNibFile, 'NIB')}
                      />
                    </label>
                  )}
                </div>

                <div>
                  <label className="label">Bidang Industri</label>
                  <input
                    className="input"
                    placeholder="Teknologi / Manufaktur / Jasa"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">No. Telepon Perusahaan</label>
                  <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Website Perusahaan</label>
                  <input
                    type="url"
                    className="input"
                    placeholder="https://perusahaan.co.id"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
              </div>

              <RegionSelect value={region} onChange={setRegion} />

              <div>
                <label className="label">
                  Alamat Detail Kantor <RequiredStar />
                </label>
                <input
                  className="input"
                  placeholder="Nama gedung, nomor jalan, RT/RW, kode pos..."
                  value={detailAddress}
                  onChange={(e) => setDetailAddress(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="label">Deskripsi Singkat Perusahaan</label>
                <textarea
                  rows={3}
                  className="input"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <button type="submit" className="btn w-full" disabled={loading}>
                <Building2 className="mr-2 h-4 w-4" />
                {loading ? 'Mendaftarkan...' : 'Daftarkan Perusahaan'}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-slate-600">
              Sudah punya akun perusahaan?{' '}
              <Link href="/login?tab=company" className="font-bold text-brand-blue hover:underline">
                Login Perusahaan
              </Link>
            </p>
          </>
        ) : (
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-brand-blue">
              <MailCheck className="h-6 w-6" />
            </div>

            <h1 className="mt-4 text-xl font-extrabold text-brand-dark">Cek Kotak Masuk Email Perusahaan</h1>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Kami telah mengirimkan tautan verifikasi ke{' '}
              <span className="font-bold text-slate-800">{email}</span>. Silakan buka email tersebut dan klik tombol{' '}
              <span className="font-semibold text-brand-blue">Verifikasi Email Sekarang</span>.
            </p>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-left text-[11px] leading-relaxed text-amber-800">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>
                <strong>Tahap Selanjutnya:</strong> Setelah email terverifikasi, akun perusahaan Anda akan berstatus{' '}
                <strong>Pending</strong> hingga disetujui oleh Admin sebelum dapat digunakan.
              </span>
            </div>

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
                Kembali ke Form Registrasi
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}