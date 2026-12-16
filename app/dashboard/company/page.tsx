'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Building2, Camera, Crown, ExternalLink, FileText, Save, Trash2, Upload } from 'lucide-react';
import { api, apiUpload, errMsg, FILE_BASE, openProtectedFile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { planBadge } from '@/lib/format';
import { Company } from '@/lib/types';
import RoleGuard from '@/components/RoleGuard';
import RegionSelect, { emptyRegion, RegionValue } from '@/components/RegionSelect';

const COMPANY_SIZE_OPTIONS = [
  '1 - 10 karyawan',
  '11 - 50 karyawan',
  '51 - 200 karyawan',
  '201 - 500 karyawan',
  '501 - 1.000 karyawan',
  'Lebih dari 1.000 karyawan',
];

const MAX_DOC_BYTES = 5 * 1024 * 1024; // 5MB
const ALLOWED_DOC_MIME = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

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

export default function CompanyProfileManagerPage() {
  const router = useRouter();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const [activeCompany, setActiveCompany] = useState<Company | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const isPendingCompany =
    user?.role === 'company' && !user.companies.some((c) => c.isVerified);

  // Logo states
  const [logoPath, setLogoPath] = useState('');
  const [pendingLogoFile, setPendingLogoFile] = useState<File | null>(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState('');
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Legal documents states (NPWP & NIB)
  const [npwpDocUrl, setNpwpDocUrl] = useState('');
  const [nibDocUrl, setNibDocUrl] = useState('');
  const [npwpFile, setNpwpFile] = useState<File | null>(null);
  const [nibFile, setNibFile] = useState<File | null>(null);

  // Form fields
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [companySize, setCompanySize] = useState('');
  const [npwp, setNpwp] = useState('');
  const [nib, setNib] = useState('');
  const [region, setRegion] = useState<RegionValue>(emptyRegion);
  const [detailAddress, setDetailAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [description, setDescription] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const RequiredStar = () => <span className="ml-0.5 font-bold text-red-600">*</span>;

  const resolveFileUrl = (raw?: string | null) => {
    if (!raw) return '';
    return raw.startsWith('http') ? raw : `${FILE_BASE}${raw}`;
  };

  const getLogoSrc = (company: Company | null) => {
    const c = company as any;
    const raw = c?.logo_path || c?.logo_url || c?.logo || '';
    return resolveFileUrl(raw);
  };

  const notifyNavbarAvatar = (avatarUrl: string) => {
    window.dispatchEvent(
      new CustomEvent('profile-updated', { detail: { avatarUrl } })
    );
  };

  const hydrateCompany = (c: Company) => {
    const raw = c as any;
    const resolvedLogo = getLogoSrc(c);
    setIsCreatingNew(false);
    setActiveCompany(c);
    setPendingLogoFile(null);
    setLogoPreviewUrl('');
    setLogoPath(resolvedLogo);

    setNpwpDocUrl(raw?.npwp_path || '');
    setNibDocUrl(raw?.nib_path || '');
    setNpwpFile(null);
    setNibFile(null);

    setName(c.name ?? '');
    setIndustry(c.industry ?? '');
    setCompanySize(c.company_size ?? '');
    setNpwp(c.npwp ? formatNpwpInput(c.npwp) : '');
    setNib(c.nib ? c.nib.replace(/\D/g, '').slice(0, 13) : '');
    setRegion({
      provinceId: c.province_id ? String(c.province_id) : '',
      regencyId: c.regency_id ?? '',
      districtId: c.district_id ?? '',
      villageId: c.village_id ?? '',
    });
    setDetailAddress(c.detail_address ?? '');
    setPhone(c.phone ?? '');
    setWebsite(c.website ?? '');
    setDescription(c.description ?? '');
  };

  const loadData = async () => {
    const cRes = await api<{ data: Company[] }>('/companies/my');
    if (cRes.data.length > 0) {
      hydrateCompany(cRes.data[0]);
    } else {
      setIsCreatingNew(true);
      setActiveCompany(null);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (isPendingCompany) {
      router.replace('/dashboard');
      return;
    }

    loadData()
      .catch((e) => setError(errMsg(e)))
      .finally(() => setLoading(false));
  }, [authLoading, isPendingCompany, router]);

  const handleNpwpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNpwp(formatNpwpInput(e.target.value));
  };

  const handleNibChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 13);
    setNib(digitsOnly);
  };

  const uploadLogoForCompany = async (companyId: number, file: File) => {
    const fd = new FormData();
    fd.append('logo', file);
    return apiUpload<{ data?: Company; logo_path?: string }>(`/companies/${companyId}/logo`, fd);
  };

  const uploadLegalDocuments = async (companyId: number) => {
    if (!npwpFile && !nibFile) return null;

    const fd = new FormData();
    if (npwpFile) fd.append('npwp_file', npwpFile);
    if (nibFile) fd.append('nib_file', nibFile);

    return apiUpload<{ data?: Company; npwp_path?: string; nib_path?: string }>(
      `/companies/${companyId}/documents`,
      fd
    );
  };

  const openDoc = async (relPath: string | undefined | null) => {
    if (!relPath) return;
    setError('');
    try {
      await openProtectedFile(relPath);
    } catch (e) {
      setError(errMsg(e));
    }
  };

  const handleDocFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (file: File | null) => void,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_DOC_MIME.includes(file.type)) {
      setError(`Format dokumen ${label} harus PDF atau JPG/PNG.`);
      e.target.value = '';
      return;
    }

    if (file.size > MAX_DOC_BYTES) {
      setError(`Ukuran file ${label} maksimal 5MB.`);
      e.target.value = '';
      return;
    }

    setError('');
    setter(file);
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setMsg('');

    if (isCreatingNew || !activeCompany) {
      setPendingLogoFile(file);
      setLogoPreviewUrl(URL.createObjectURL(file));
      return;
    }

    setUploadingLogo(true);
    try {
      const res = await uploadLogoForCompany(activeCompany.id, file);
      if (res.data) {
        hydrateCompany(res.data);
        notifyNavbarAvatar(getLogoSrc(res.data));
      } else if (res.logo_path) {
        const nextUrl = resolveFileUrl(res.logo_path);
        setLogoPath(nextUrl);
        notifyNavbarAvatar(nextUrl);
      } else {
        notifyNavbarAvatar('');
      }
      setMsg('Logo perusahaan berhasil diperbarui!');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setUploadingLogo(false);
    }
  };

  const displayedLogo = logoPreviewUrl || logoPath;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setError('');

    if (!displayedLogo && !pendingLogoFile) {
      setError('Logo perusahaan wajib diunggah terlebih dahulu.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const npwpDigits = npwp.replace(/\D/g, '');
    if (npwpDigits.length !== 15 && npwpDigits.length !== 16) {
      setError('Nomor NPWP perusahaan wajib diisi dengan 15 digit atau 16 digit.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (nib.length !== 13) {
      setError('Nomor Induk Berusaha (NIB) wajib diisi tepat 13 digit angka.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    setSaving(true);
    try {
      const body = {
        name,
        industry: industry || null,
        companySize: companySize || null,
        npwp: npwp || null,
        nib: nib || null,
        provinceId: region.provinceId || null,
        regencyId: region.regencyId || null,
        districtId: region.districtId || null,
        villageId: region.villageId || null,
        detailAddress: detailAddress || null,
        phone: phone || null,
        website: website || null,
        description: description || null,
      };
      if (isCreatingNew) {
        const res = await api<{ data: Company }>('/companies', { method: 'POST', body });
        let createdCompany = res.data;

        if (pendingLogoFile && createdCompany?.id) {
          const logoRes = await uploadLogoForCompany(createdCompany.id, pendingLogoFile);
          if (logoRes.data) createdCompany = logoRes.data;
        }

        const docRes = await uploadLegalDocuments(createdCompany.id);
        if (docRes?.data) createdCompany = docRes.data;

        await refreshUser();
        hydrateCompany(createdCompany);
        notifyNavbarAvatar(getLogoSrc(createdCompany));
        setMsg('Profil perusahaan berhasil disimpan & dihubungkan ke akunmu!');
      } else if (activeCompany) {
        const res = await api<{ data: Company }>(`/companies/${activeCompany.id}`, {
          method: 'PATCH',
          body,
        });
        let updatedCompany = res.data;

        const docRes = await uploadLegalDocuments(activeCompany.id);
        if (docRes?.data) updatedCompany = docRes.data;

        hydrateCompany(updatedCompany);
        notifyNavbarAvatar(getLogoSrc(updatedCompany));
        setMsg('Profil & legalitas perusahaan berhasil diperbarui!');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(errMsg(e));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setSaving(false);
    }
  };

  const npwpDigitCount = npwp.replace(/\D/g, '').length;

  if (authLoading || isPendingCompany || loading) {
    return (
      <RoleGuard roles={['company', 'admin', 'super_admin']}>
        <div className="mx-auto max-w-5xl px-4 py-12 text-center text-sm text-slate-500">Memuat profil perusahaan...</div>
      </RoleGuard>
    );
  }

  return (
    <RoleGuard roles={['company', 'admin', 'super_admin']}>
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-10">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-brand-blue"
          >
            <ArrowLeft className="mr-1.5 h-4 w-4" /> Kembali ke Dashboard
          </Link>
        </div>

        {msg && <div className="alert-ok">{msg}</div>}
        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="card space-y-6">
          <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {isCreatingNew ? 'Lengkapi Profil & Legalitas Perusahaan' : `Profil & Legalitas: ${activeCompany?.name}`}
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Lengkapi logo, skala perusahaan, NPWP, NIB, lokasi provinsi, serta alamat detail kantor. Kolom bertanda{' '}
                <span className="font-bold text-red-600">*</span> wajib diisi.
              </p>
            </div>

            {activeCompany && (
              <div className="flex shrink-0 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-100 bg-white text-brand-blue shadow-xs">
                  <Crown className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-slate-500">Status Paket:</span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        planBadge[activeCompany.subscription_plan]
                      }`}
                    >
                      {activeCompany.subscription_plan}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Kuota Lowongan Aktif: <span className="font-semibold text-slate-900">{activeCompany.max_active_jobs} lowongan</span>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* LOGO PERUSAHAAN (WAJIB) */}
          <div
            className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border p-4 ${
              !displayedLogo ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                {displayedLogo ? (
                  <img src={displayedLogo} alt="Logo Perusahaan" className="h-full w-full object-contain p-1.5" />
                ) : (
                  <Building2 className="h-7 w-7 text-slate-400" />
                )}
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Logo Perusahaan <RequiredStar />
                </h2>
                <p className="text-xs text-slate-500">
                  Wajib diunggah. Format PNG, JPG, atau WEBP rasio 1:1 (maks. 2MB).
                </p>
                {pendingLogoFile && (
                  <p className="mt-1 text-[11px] font-medium text-brand-blue">
                    Siap diunggah saat menyimpan: {pendingLogoFile.name}
                  </p>
                )}
              </div>
            </div>

            <label className="btn-outline cursor-pointer text-xs">
              <Camera className="mr-1.5 h-4 w-4" />
              {uploadingLogo ? 'Mengunggah...' : displayedLogo ? 'Ubah Logo' : 'Upload Logo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleLogoChange}
                disabled={uploadingLogo}
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">
                Nama Perusahaan (PT / CV) <RequiredStar />
              </label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div>
              <label className="label">Bidang Industri</label>
              <input
                className="input"
                placeholder="Teknologi Informasi / Konstruksi"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Skala Perusahaan (Jumlah Karyawan)</label>
              <select
                className="input"
                value={companySize}
                onChange={(e) => setCompanySize(e.target.value)}
              >
                <option value="">-- Pilih Skala Perusahaan --</option>
                {companySize && !COMPANY_SIZE_OPTIONS.includes(companySize) && (
                  <option value={companySize}>{companySize}</option>
                )}
                {COMPANY_SIZE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">No. Telepon Kantor</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>

            {/* NPWP PERUSAHAAN (15-16 DIGIT) */}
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

            {/* NIB PERUSAHAAN (13 DIGIT) */}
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
              <div className="flex items-center justify-between">
                <label className="label">Upload Dokumen NPWP (PDF / JPG)</label>
                {npwpDocUrl && !npwpFile && (
                  <button type="button" onClick={() => openDoc(npwpDocUrl)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-blue hover:underline">
                    <ExternalLink className="h-3 w-3" /> Lihat File
                  </button>
                )}
              </div>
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
                    title="Hapus pilihan file NPWP"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 transition hover:border-brand-blue hover:bg-slate-100/70">
                  <Upload className="h-4 w-4 text-brand-blue" />
                  <span>{npwpDocUrl ? 'Ganti file NPWP (maks. 5MB)' : 'Pilih file NPWP (maks. 5MB)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => handleDocFileChange(e, setNpwpFile, 'NPWP')}
                  />
                </label>
              )}
            </div>

            {/* UPLOAD DOKUMEN NIB */}
            <div>
              <div className="flex items-center justify-between">
                <label className="label">Upload Dokumen NIB (PDF / JPG)</label>
                {nibDocUrl && !nibFile && (
                  <button type="button" onClick={() => openDoc(nibDocUrl)} className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-blue hover:underline">
                    <ExternalLink className="h-3 w-3" /> Lihat File
                  </button>
                )}
              </div>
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
                    title="Hapus pilihan file NIB"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-xs text-slate-600 transition hover:border-brand-blue hover:bg-slate-100/70">
                  <Upload className="h-4 w-4 text-brand-blue" />
                  <span>{nibDocUrl ? 'Ganti file NIB (maks. 5MB)' : 'Pilih file NIB (maks. 5MB)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="hidden"
                    onChange={(e) => handleDocFileChange(e, setNibFile, 'NIB')}
                  />
                </label>
              )}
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
            <label className="label">Deskripsi Perusahaan</label>
            <textarea
              rows={3}
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" className="btn" disabled={saving}>
              <Save className="mr-2 h-4 w-4" />
              {saving ? 'Menyimpan...' : 'Simpan Perubahan Profil'}
            </button>
          </div>
        </form>
      </div>
    </RoleGuard>
  );
}