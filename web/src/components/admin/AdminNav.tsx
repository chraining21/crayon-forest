"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { brand } from "@/lib/brand";
import { api, REMOTE } from "@/lib/store";
import { logout } from "./AdminGate";

const items = [
  { href: "/admin", label: "報名與繳費" },
  { href: "/admin/courses", label: "課程上架" },
  { href: "/admin/teachers", label: "老師" },
  { href: "/admin/settings", label: "教室資料" },
] as const;

export function AdminNav() {
  const path = usePathname();
  return (
    <aside className="admin-nav">
      <div className="admin-brand">
        <span>{brand.shortName}</span>
        <span className="small muted">老闆後台</span>
      </div>
      <nav aria-label="後台選單">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={path === i.href ? "page" : undefined}>
            {i.label}
          </Link>
        ))}
      </nav>
      <div className="admin-demo small">
        {REMOTE ? (
          <p>已連線到後端，資料存在資料庫。</p>
        ) : (
          <p>示範後台：不用登入，資料只存在這台瀏覽器。正式版需要老闆帳號登入。</p>
        )}
        <div className="admin-demo-actions">
          <Link href="/">看前台</Link>
          {REMOTE ? (
            <button type="button" className="link-btn" onClick={logout}>
              登出
            </button>
          ) : (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              if (confirm("要把示範資料還原成一開始的樣子嗎？你改過的課程和報名都會消失。")) api.reset();
            }}
          >
            還原示範資料
          </button>
          )}
        </div>
      </div>
    </aside>
  );
}
