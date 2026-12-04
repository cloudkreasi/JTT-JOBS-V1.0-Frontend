'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, FileText, Trash2, Upload } from 'lucide-react';
import { apiUpload, errMsg } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import RegionSelect, { emptyRegion, RegionValue } from '@/components/RegionSelect';

function formatNpwpInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);

  // Format 16 digit (NPWP baru)
  if (digits.length > 15) {
    return `${digits.slice(0, 4)}.${digits.slice(4, 8)}.${digits.slice(8, 12)}.${digits.slice(12, 16)}`;
  }

  // Format 15 digit (NPWP standar: 00.000.000.0-000.000)
  let formatted = '';
  if (digits.length > 0) formatted += digits.slice(0, 2);
  if (digits.length > 2) formatted += '.' + digits.slice(2, 5);
  if (digits.length > 5) formatted += '.' + digits.slice(5, 8);
  if (digits.length > 8) formatted += '.' + digits.slice(8, 9);
  if (digits.length > 9) formatted += '-' + digits.slice(9, 12);
  if (digits.length > 12) formatted += '.' + digits.slice(12, 15);
  return formatted;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIME = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

export default function RegisterCompanyPage() {
  const router = useRouter();
  const { registerCompany } = useAuth();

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

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
      const newUser = await registerCompany({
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
      } as any);

      if (npwpFile || nibFile) {
        const companyId = newUser.companies?.[0]?.companyId;
        if (companyId) {
          const fd = new FormData();
          if (npwpFile) fd.append('npwp_file', npwpFile);
          if (nibFile) fd.append('nib_file', nibFile);
          try {
            await apiUpload(`/companies/${companyId}/documents`, fd);
          } catch (uploadErr) {
            // Akun sudah terbuat; arahkan ke profil agar dokumen bisa diunggah ulang
            alert(`Akun berhasil dibuat, tetapi dokumen gagal diunggah: ${errMsg(uploadErr)}\nSilakan unggah ulang di halaman Profil Perusahaan.`);
            router.push('/dashboard/company');
            return;
          }
        }
      }

      router.push('/dashboard');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const npwpDigitCount = npwp.replace(/\D/g, '').length;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="card">
        <h1 className="text-xl font-extrabold text-brand-dark">Pendaftaran Akun Perusahaan</h1>
        <p className="mt-1 text-xs text-slate-500">
          Lengkapi identitas perusahaan beserta NPWP dan NIB untuk mulai membuka lowongan. Kolom bertanda{' '}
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
              <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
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
              <input className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
            </div>

            {/* NPWP PERUSAHAAN (WAJIB) */}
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

            {/* NIB PERUSAHAAN (WAJIB) */}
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

            {/* UPLOAD DOKUMEN NPWP */}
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

            {/* UPLOAD DOKUMEN NIB */}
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

          {/* WILAYAH (PROVINSI, KOTA/KAB, KECAMATAN, KELURAHAN) */}
          <RegionSelect value={region} onChange={setRegion} />

          {/* ALAMAT DETAIL KANTOR (WAJIB) */}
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
            <textarea rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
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
      </div>
    </div>
  );
}