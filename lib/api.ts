const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';
export const FILE_BASE = BASE.replace(/\/api\/?$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: { field: string; message: string }[]
  ) {
    super(message);
  }
}

function clearAuthSession() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
    document.cookie = 'jt_token=; Path=/; Max-Age=0; SameSite=Lax';
    document.cookie = 'jt_role=; Path=/; Max-Age=0; SameSite=Lax';
  }
}

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown } = {}
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const isFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  if (!isFormData && opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(BASE + path, {
    method: opts.method ?? 'GET',
    headers,
    body:
      opts.body === undefined
        ? undefined
        : isFormData
        ? (opts.body as FormData)
        : JSON.stringify(opts.body),
    cache: 'no-store',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      clearAuthSession();
    }
    throw new ApiError(res.status, data.message ?? 'Terjadi kesalahan pada server', data.errors);
  }
  return data as T;
}

export async function apiUpload<T>(path: string, formData: FormData): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(BASE + path, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      clearAuthSession();
    }
    throw new ApiError(res.status, data.message ?? 'Gagal mengunggah file', data.errors);
  }
  return data as T;
}

/**
 * Membuka file privat (CV kandidat, NPWP, NIB perusahaan) dengan menyertakan Bearer token
 * Tab dibuka lebih awal agar tidak diblokir oleh pop-up blocker browser.
 */
export async function openProtectedFile(relativePath: string) {
  if (!relativePath) return;
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const url = relativePath.startsWith('http') ? relativePath : `${FILE_BASE}${relativePath}`;

  const newTab = window.open('', '_blank', 'noopener,noreferrer');

  try {
    const res = await fetch(url, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!res.ok) {
      newTab?.close();
      const err = await res.json().catch(() => ({}));
      throw new ApiError(
        res.status,
        err.message ?? 'Kamu tidak memiliki akses untuk membuka file ini'
      );
    }

    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);

    if (newTab) {
      newTab.location.href = blobUrl;
    } else {
      window.location.href = blobUrl;
    }

    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch (err) {
    newTab?.close();
    throw err;
  }
}

export function qs(o: Record<string, string | number | undefined>) {
  const p = new URLSearchParams();
  Object.entries(o).forEach(([k, v]) => {
    if (v !== undefined && v !== '') p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : '';
}

export function errMsg(e: unknown) {
  if (e instanceof ApiError) {
    return e.errors?.length
      ? e.errors.map((x) => `${x.field}: ${x.message}`).join(', ')
      : e.message;
  }
  return 'Tidak dapat terhubung ke server backend. Pastikan server backend sudah berjalan.';
}