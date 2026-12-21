"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Bookmark,
  Briefcase,
  Building2,
  ChevronDown,
  FileText,
  HelpCircle,
  LogIn,
  LogOut,
  Menu,
  User as UserIcon,
  UserCircle,
  X,
} from "lucide-react";
import { api, FILE_BASE } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { roleLabel } from "@/lib/format";

function resolveAvatarUrl(path?: string | null, cacheBust = false): string {
  if (!path || typeof path !== "string") return "";
  const trimmed = path.trim();
  if (!trimmed) return "";

  let fullUrl = trimmed;
  if (
    !trimmed.startsWith("http://") &&
    !trimmed.startsWith("https://") &&
    !trimmed.startsWith("data:") &&
    !trimmed.startsWith("blob:")
  ) {
    const base = FILE_BASE.replace(/\/+$/, "");
    const rel = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
    fullUrl = `${base}${rel}`;
  }

  if (cacheBust && !fullUrl.startsWith("data:") && !fullUrl.startsWith("blob:")) {
    const sep = fullUrl.includes("?") ? "&" : "?";
    return `${fullUrl}${sep}t=${Date.now()}`;
  }
  return fullUrl;
}

function extractPhotoPath(obj: unknown, depth = 0): string {
  if (!obj || typeof obj !== "object" || depth > 4) return "";
  if (Array.isArray(obj)) {
    return obj.length > 0 ? extractPhotoPath(obj[0], depth + 1) : "";
  }
  const record = obj as Record<string, unknown>;
  const keys = [
    "photo_path",
    "photoPath",
    "photo_url",
    "photoUrl",
    "avatar_path",
    "avatar_url",
    "profile_photo",
    "logo_path",
    "logoPath",
    "logo_url",
    "logoUrl",
    "logo",
  ];

  for (const key of keys) {
    const val = record[key];
    if (typeof val === "string" && val.trim()) {
      return val.trim();
    }
  }

  for (const nestedKey of ["data", "profile", "candidate", "company", "companies", "user"]) {
    if (record[nestedKey] && typeof record[nestedKey] === "object") {
      const found = extractPhotoPath(record[nestedKey], depth + 1);
      if (found) return found;
    }
  }

  return "";
}

function NavbarContent() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [fetchedAvatar, setFetchedAvatar] = useState("");
  const [overrideAvatar, setOverrideAvatar] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const directAvatar = resolveAvatarUrl(extractPhotoPath(user));

  const loadAvatar = useCallback(
    async (cacheBust = false) => {
      if (!user) {
        setFetchedAvatar("");
        setOverrideAvatar(null);
        return;
      }

      const endpoints =
        user.role === "candidate"
          ? ["/candidate/profile"]
          : user.role === "company"
            ? ["/companies/my"]
            : [];

      for (const ep of endpoints) {
        try {
          const res = await api<unknown>(ep);
          const path = extractPhotoPath(res);
          setImgError(false);
          setFetchedAvatar(path ? resolveAvatarUrl(path, cacheBust) : "");
          return;
        } catch {
          // lanjut coba jika ada endpoint lain
        }
      }

      if (!directAvatar) {
        setFetchedAvatar("");
      }
    },
    [user, directAvatar]
  );

  useEffect(() => {
    setOverrideAvatar(null);
    loadAvatar(false);
  }, [loadAvatar, pathname]);

  useEffect(() => {
    const onProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ avatarUrl?: string | null }>).detail;
      if (detail && "avatarUrl" in detail) {
        setImgError(false);
        setOverrideAvatar(
          detail.avatarUrl ? resolveAvatarUrl(detail.avatarUrl, true) : ""
        );
      } else {
        setOverrideAvatar(null);
        loadAvatar(true);
      }
    };

    window.addEventListener("profile-updated", onProfileUpdated);
    return () => window.removeEventListener("profile-updated", onProfileUpdated);
  }, [loadAvatar]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [profileMenuOpen]);

  const rawResolved =
    overrideAvatar !== null ? overrideAvatar : fetchedAvatar || directAvatar;
  const avatarSrc = !imgError ? rawResolved : "";

  useEffect(() => {
    setMobileOpen(false);
    setProfileMenuOpen(false);
  }, [pathname, searchParams]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const isStaffPortal =
    pathname.startsWith("/admin") || pathname.startsWith("/superadmin");
  if (isStaffPortal && !user) return null;

  const isAdminRole = user?.role === "admin" || user?.role === "super_admin";
  const isCandidate = user?.role === "candidate";

  let links: { href: string; label: string; icon?: "jobs" | "companies" }[] = [
    { href: "/jobs", label: "Lowongan Pekerjaan", icon: "jobs" },
    { href: "/companies", label: "Perusahaan", icon: "companies" },
  ];

  if (isCandidate) {
    links = [
      { href: "/jobs", label: "Lowongan Pekerjaan", icon: "jobs" },
      { href: "/companies", label: "Perusahaan", icon: "companies" },
    ];
  } else if (user?.role === "company") {
    links = [
      { href: "/dashboard", label: "Dashboard Rekrutmen" },
      { href: "/dashboard/company", label: "Profil Perusahaan" },
      { href: "/", label: "Portal Publik" },
    ];
  } else if (isAdminRole) {
    links = [
      { href: "/admin?tab=companies", label: "Data Perusahaan" },
      { href: "/admin?tab=candidates", label: "Data Kandidat" },
    ];
  }

  const currentAdminTab =
    searchParams.get("tab") === "candidates" ? "candidates" : "companies";

  const isLinkActive = (href: string) => {
    if (href.startsWith("/admin?tab=")) {
      const targetTab = href.split("tab=")[1];
      return pathname === "/admin" && currentAdminTab === targetTab;
    }
    if (href === "/") {
      return pathname === "/";
    }
    if (href === "/dashboard") {
      return (
        pathname === "/dashboard" ||
        pathname.startsWith("/dashboard/recruitments")
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = () => {
    const prevRole = user?.role;
    setMobileOpen(false);
    setProfileMenuOpen(false);
    logout();

    if (prevRole === "admin") {
      window.location.replace("/admin");
    } else if (prevRole === "super_admin") {
      window.location.replace("/superadmin");
    } else {
      window.location.replace("/");
    }
  };

  const homeHref =
    user?.role === "admin"
      ? "/admin?tab=companies"
      : user?.role === "super_admin"
        ? "/superadmin"
        : user?.role === "company"
          ? "/dashboard"
          : "/";

  return (
    <>
      <header className="fixed left-0 top-0 z-50 h-16 w-[100vw] border-b border-blue-200/80 bg-[#F7FAFF] shadow-sm shadow-blue-900/5">
        <div className="h-[3px] w-full bg-gradient-to-r from-sky-400 via-brand-blue to-blue-600" />

        <div
          className={
            isStaffPortal && isAdminRole
              ? "flex h-[calc(100%-3px)] w-full items-center justify-between px-4 sm:px-6"
              : "mx-auto flex h-[calc(100%-3px)] max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10"
          }
        >
          {/* Kiri: Logo + Navigasi */}
          <div className="flex h-full items-center gap-8">
            <Link href={homeHref} className="flex shrink-0 items-center">
              <Image
                src="/images/Logo Jalur Tumbuh.jpeg"
                alt="Logo Jalurtumbuh"
                width={180}
                height={50}
                className="h-12 w-auto rounded-md object-contain mix-blend-multiply"
                priority
              />
            </Link>

            {links.length > 0 && (
              <nav className="hidden items-center gap-2 md:flex">
                {links.map((item) => {
                  const active = isLinkActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? "bg-blue-50 text-brand-blue"
                          : "text-slate-700 hover:bg-white hover:text-brand-blue"
                      }`}
                    >
                      {item.icon === "jobs" && <Briefcase className="h-4 w-4 shrink-0" />}
                      {item.icon === "companies" && <Building2 className="h-4 w-4 shrink-0" />}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Kanan: Kandidat Login / Role Lain / Publik */}
          <div className="hidden items-center gap-3 md:flex">
            {isCandidate && user ? (
              <>
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    className="group flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2 text-sm font-semibold text-slate-800 transition hover:bg-white"
                  >
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={user.name}
                        onError={() => setImgError(true)}
                        className="h-8 w-8 shrink-0 rounded-full border border-blue-200 object-cover"
                      />
                    ) : (
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-brand-blue">
                        <UserIcon className="h-4 w-4" />
                      </span>
                    )}
                    <span className="max-w-[160px] truncate">{user.name}</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-all group-hover:text-brand-blue ${
                        profileMenuOpen
                          ? "rotate-180 text-brand-blue"
                          : "text-slate-500"
                      }`}
                    />
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white py-2 shadow-xl">
                      <Link
                        href="/profile"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue"
                      >
                        <UserIcon className="h-4 w-4 text-slate-500" />
                        <span>Profil</span>
                      </Link>
                      <Link
                        href="/applications"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue"
                      >
                        <FileText className="h-4 w-4 text-slate-500" />
                        <span>Riwayat Lamaran</span>
                      </Link>
                      <button
                        type="button"
                        disabled
                        className="flex w-full cursor-not-allowed items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-slate-400"
                      >
                        <Bookmark className="h-4 w-4 text-slate-400" />
                        <span>Lowongan disimpan</span>
                      </button>

                      <div className="my-1.5 border-t border-slate-100" />

                      <button
                        type="button"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-brand-blue"
                      >
                        <HelpCircle className="h-4 w-4 text-slate-500" />
                        <span>Bantuan</span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" /> Keluar
                </button>
              </>
            ) : user ? (
              <>
                <div
                  className={`flex items-center rounded-full border border-blue-200/80 bg-white pr-2 text-xs shadow-2xs ${
                    avatarSrc ? "gap-2 py-1 pl-1.5" : "gap-2.5 py-1.5 pl-3"
                  }`}
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={user.name}
                      onError={() => setImgError(true)}
                      className={`h-6 w-6 shrink-0 rounded-full border border-blue-200/80 ${
                        user.role === "company"
                          ? "bg-white object-contain p-0.5"
                          : "object-cover"
                      }`}
                    />
                  ) : (
                    <UserCircle className="h-4 w-4 shrink-0 text-brand-blue" />
                  )}
                  <span className="max-w-[160px] truncate font-semibold text-slate-800">
                    {user.name}
                  </span>
                  <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-brand-blue">
                    {roleLabel[user.role] ?? user.role}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors duration-150 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <LogOut className="h-3.5 w-3.5" /> Keluar
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-blue to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-blue-600/25 transition-colors duration-150 hover:from-blue-600 hover:to-blue-700"
                >
                  <LogIn className="h-4 w-4" /> Masuk / Daftar
                </Link>

                <div className="mx-0.5 h-5 w-px bg-blue-200/70" />

                <Link
                  href="/login?tab=company"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-4 py-2 text-sm font-semibold text-brand-blue transition-colors duration-150 hover:border-brand-blue hover:bg-blue-50"
                >
                  <Building2 className="h-4 w-4" /> Untuk Perusahaan
                </Link>
              </>
            )}
          </div>

          {/* Tombol Hamburger Mobile */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-blue-200 bg-white text-slate-700 shadow-2xs transition-colors duration-150 hover:bg-blue-50 md:hidden"
            aria-label="Menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? (
              <X className="h-5 w-5 text-brand-blue" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* Backdrop & Panel Menu Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35"
            onClick={() => setMobileOpen(false)}
          />

          <div className="fixed left-0 right-0 top-16 max-h-[calc(100vh-4rem)] overflow-y-auto border-b border-blue-100 bg-white px-4 pb-6 pt-4 shadow-2xl">
            {links.length > 0 && (
              <nav className="mb-4 flex flex-col space-y-1.5 border-b border-slate-100 pb-4">
                {links.map((item) => {
                  const active = isLinkActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? "bg-blue-50 text-brand-blue"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {item.icon === "jobs" && <Briefcase className="h-4 w-4 shrink-0" />}
                      {item.icon === "companies" && <Building2 className="h-4 w-4 shrink-0" />}
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            <div>
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={user.name}
                        onError={() => setImgError(true)}
                        className={`h-8 w-8 shrink-0 rounded-full border border-blue-200 ${
                          user.role === "company"
                            ? "bg-white object-contain p-0.5"
                            : "object-cover"
                        }`}
                      />
                    ) : (
                      <UserCircle className="h-6 w-6 shrink-0 text-brand-blue" />
                    )}
                    <div>
                      <p className="text-sm font-bold text-slate-800">{user.name}</p>
                      <p className="text-xs font-medium text-brand-blue">
                        {roleLabel[user.role] ?? user.role}
                      </p>
                    </div>
                  </div>

                  {isCandidate && (
                    <div className="flex flex-col space-y-1">
                      <Link
                        href="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <UserIcon className="h-4 w-4 text-slate-500" />
                        <span>Profil</span>
                      </Link>
                      <Link
                        href="/applications"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <FileText className="h-4 w-4 text-slate-500" />
                        <span>Riwayat Lamaran</span>
                      </Link>
                      <button
                        type="button"
                        disabled
                        className="flex w-full cursor-not-allowed items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-slate-400"
                      >
                        <Bookmark className="h-4 w-4 text-slate-400" />
                        <span>Lowongan disimpan</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileOpen(false)}
                        className="flex w-full items-center gap-2.5 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <HelpCircle className="h-4 w-4 text-slate-500" />
                        <span>Bantuan</span>
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-3 text-sm font-semibold text-rose-600 transition-colors duration-150 hover:bg-rose-100"
                  >
                    <LogOut className="h-4 w-4" /> Keluar Akun
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue to-blue-600 py-3 text-sm font-semibold text-white shadow-sm"
                  >
                    <LogIn className="h-4 w-4" /> Masuk / Daftar Kandidat
                  </Link>
                  <Link
                    href="/login?tab=company"
                    onClick={() => setMobileOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 py-3 text-sm font-semibold text-brand-blue transition-colors duration-150 hover:bg-blue-100"
                  >
                    <Building2 className="h-4 w-4" /> Untuk Perusahaan
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default function Navbar() {
  return (
    <Suspense
      fallback={
        <header className="fixed left-0 top-0 z-50 h-16 w-[100vw] border-b border-blue-200/80 bg-[#F7FAFF]" />
      }
    >
      <NavbarContent />
    </Suspense>
  );
}