'use client';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { homeFor, useAuth } from '@/lib/auth';
import { Role } from '@/lib/types';

export default function RoleGuard({
  roles,
  children,
}: {
  roles: Role[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = Boolean(user && roles.includes(user.role));

  useEffect(() => {
    if (loading) return;

    if (!user) {
      const target = pathname && pathname !== '/login' ? `?redirect=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${target}`);
      router.refresh();
      return;
    }

    if (!allowed) {
      router.replace(homeFor(user.role));
      router.refresh();
    }
  }, [user, loading, allowed, pathname, router]);

  if (loading || !allowed) {
    return (
      <div className="flex min-h-[50vh] w-full items-center justify-center">
        <div className="text-sm text-slate-500">Memeriksa hak akses...</div>
      </div>
    );
  }

  return <>{children}</>;
}