import { NextRequest, NextResponse } from 'next/server';

const HOME_BY_ROLE: Record<string, string> = {
  super_admin: '/superadmin',
  admin: '/admin',
  company: '/dashboard',
  candidate: '/',
};

function decodeJwtExp(token: string): number | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get('jt_token')?.value;
  const role = req.cookies.get('jt_role')?.value;

  // Cek apakah token ada dan belum kedaluwarsa
  const exp = token ? decodeJwtExp(token) : null;
  const isAuthenticated = Boolean(token && role && exp && exp * 1000 > Date.now());

  // 1. Halaman Super Admin: biarkan tampil form login internal jika belum login,
  // tapi tolak jika sudah login dengan role selain super_admin
  if (pathname.startsWith('/superadmin')) {
    if (isAuthenticated && role !== 'super_admin') {
      return NextResponse.redirect(new URL(HOME_BY_ROLE[role!] || '/', req.url));
    }
  }

  // 2. Halaman Admin: biarkan tampil form login internal jika belum login,
  // tapi tolak jika sudah login dengan role selain admin / super_admin
  if (pathname.startsWith('/admin')) {
    if (isAuthenticated && role !== 'admin' && role !== 'super_admin') {
      return NextResponse.redirect(new URL(HOME_BY_ROLE[role!] || '/', req.url));
    }
  }

  // 3. Proteksi halaman Dashboard Perusahaan
  if (pathname.startsWith('/dashboard')) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
    if (role !== 'company' && role !== 'admin' && role !== 'super_admin') {
      return NextResponse.redirect(new URL(HOME_BY_ROLE[role!] || '/', req.url));
    }
  }

  // 4. Proteksi halaman khusus Kandidat (Profil, Riwayat Lamaran, Form Lamar)
  const isCandidateOnly =
    pathname.startsWith('/profile') ||
    pathname.startsWith('/applications') ||
    /^\/jobs\/[^/]+\/apply/.test(pathname);

  if (isCandidateOnly) {
    if (!isAuthenticated) {
      return NextResponse.redirect(new URL('/login', req.url));
    }
    if (role !== 'candidate') {
      return NextResponse.redirect(new URL(HOME_BY_ROLE[role!] || '/', req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/superadmin/:path*',
    '/admin/:path*',
    '/dashboard/:path*',
    '/profile/:path*',
    '/applications/:path*',
    '/jobs/:slug/apply/:path*',
  ],
};