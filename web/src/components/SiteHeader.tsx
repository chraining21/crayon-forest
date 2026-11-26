"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { brand } from "@/lib/brand";

const links = [
  { href: "/#courses", label: "課程" },
  { href: "/#teachers", label: "老師" },
  { href: "/#how", label: "報名方式" },
  { href: "/#visit", label: "交通與聯絡" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Link href="/" className="logo" onClick={() => setOpen(false)}>
          <svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M20 4c-7 7-12 13-12 20a12 12 0 0 0 24 0c0-7-5-13-12-20z" fill="var(--deco-1)" />
            <path d="M20 14v22" stroke="var(--card)" strokeWidth="3" strokeLinecap="round" />
            <path d="M20 22l-5-4M20 28l6-5" stroke="var(--card)" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <span>{brand.name}</span>
        </Link>
        <button
          type="button"
          className="btn btn-ghost btn-sm menu-toggle"
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          <span className="sr-only">{open ? "關閉選單" : "開啟選單"}</span>
        </button>
        <nav id="site-nav" className="site-nav" data-open={open} aria-label="主選單">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
              {l.label}
            </a>
          ))}
          <Link href="/enroll" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
            我要報名
          </Link>
        </nav>
      </div>
    </header>
  );
}
