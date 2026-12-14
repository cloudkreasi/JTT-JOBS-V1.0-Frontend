"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, LogIn, LogOut, Menu, UserCircle, X } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { roleLabel } from "@/lib/format";

export default function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHash, setActiveHash] = useState("");

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (pathname !== "/") {
      setActiveHash("");
      return;
    }

    const sectionIds = ["kategori", "keunggulan"];
    const initialHash = window.location.hash.replace("#", "");
    setActiveHash(sectionIds.includes(initialHash) ? initialHash : "");

    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        if (window.scrollY < 100) {
          setActiveHash((prev) => (prev !== "" ? "" : prev));
        } else {
          const scrollPosition = window.scrollY + 140;
          let current = "";
          for (let i = sectionIds.length - 1; i >= 0; i--) {
            const el = document.getElementById(sectionIds[i]);
            if (el && el.offsetTop <= scrollPosition) {
              current = sectionIds[i];
              break;
            }
          }
          setActiveHash((prev) => (prev !== current ? current : prev));
        }
        ticking = false;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  const isStaffPortal =
    pathname.startsWith("/admin") || pathname.startsWith("/superadmin");
  if (isStaffPortal && !user) return null;

  const isAdminRole =
    user?.role === "admin" || user?.role === "super_admin";

  let links: { href: string; label: string }[] = [
    { href: "/", label: "Lowongan" },
    { href: "/#kategori", label: "Kategori" },
    { href: "/#keunggulan", label: "Keunggulan" },
  ];

  if (user?.role === "candidate") {
    links = [
      { href: "/", label: "Cari Lowongan" },
      { href: "/applications", label: "Lamaran Saya" },
      { href: "/profile", label: "Profil & CV" },
    ];
  } else if (user?.role === "company") {
    links = [
      { href: "/dashboard", label: "Dashboard Rekrutmen" },
      { href: "/dashboard/company", label: "Profil Perusahaan" },
      { href: "/", label: "Portal Publik" },
    ];
  } else if (isAdminRole) {
    links = [];
  }

  const isLinkActive = (href: string) => {
    if (href.startsWith("/#")) {
      const hash = href.slice(2);
      return pathname === "/" && activeHash === hash;
    }
    if (href === "/") {
      return pathname === "/" && activeHash === "";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLinkClick = (href: string) => {
    if (href.startsWith("/#")) {
      setActiveHash(href.slice(2));
    } else if (href === "/") {
      setActiveHash("");
    }
  };

  const handleLogout = () => {
    const prevRole = user?.role;
    setMobileOpen(false);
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
      ? "/admin"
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
            <Link
              href={homeHref}
              onClick={() => handleLinkClick(homeHref)}
              className="flex shrink-0 items-center"
            >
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
              <nav className="hidden items-center gap-1.5 md:flex">
                {links.map((item) => {
                  const active = isLinkActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => handleLinkClick(item.href)}
                      className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? "bg-brand-blue/10 text-brand-blue ring-1 ring-brand-blue/20"
                          : "text-slate-600 hover:bg-white hover:text-brand-blue"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Kanan: Profil & Keluar / Login */}
          <div className="hidden items-center gap-2.5 md:flex">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 rounded-full border border-blue-200/80 bg-white py-1.5 pl-3 pr-2 text-xs shadow-2xs">
                  <UserCircle className="h-4 w-4 shrink-0 text-brand-blue" />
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
                      onClick={() => {
                        handleLinkClick(item.href);
                        setMobileOpen(false);
                      }}
                      className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? "bg-blue-50 text-brand-blue"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}

            <div>
              {user ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <UserCircle className="h-6 w-6 shrink-0 text-brand-blue" />
                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          {user.name}
                        </p>
                        <p className="text-xs font-medium text-brand-blue">
                          {roleLabel[user.role] ?? user.role}
                        </p>
                      </div>
                    </div>
                  </div>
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