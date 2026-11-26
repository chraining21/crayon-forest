"use client";

import Link from "next/link";
import { brand } from "@/lib/brand";
import { useDB } from "@/lib/store";

export function SiteFooter() {
  const { info } = useDB();
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <p className="footer-name">{brand.name}</p>
          <p className="muted small">{info.address}</p>
          <p className="muted small">電話：{info.phone}</p>
        </div>
        <div className="footer-meta small muted">
          <p>這是虛構教室的示範網站，課程、價格與人物皆為示範資料。</p>
          <p>
            與 AI 協作完成 · <Link href="/admin">看看老闆後台</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
