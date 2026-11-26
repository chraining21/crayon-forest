"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { brand, themes, type ThemeId } from "@/lib/brand";

const KEY = "crayon-forest-theme";

const swatches: Record<ThemeId, string[]> = {
  crayon: ["#fbf6ec", "#c2461f", "#5b8c3a", "#4a90c2"],
  storybook: ["#f3f1e7", "#3f6b4a", "#e2a93b", "#b5485d"],
  kraft: ["#efe3cf", "#b83a26", "#6c8ebf", "#d9b35a"],
};

function subscribeTheme(cb: () => void) {
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => mo.disconnect();
}

const readTheme = () => (document.documentElement.getAttribute("data-theme") as ThemeId) ?? brand.defaultTheme;

export function ThemeSwitcher() {
  const [open, setOpen] = useState(false);
  const current = useSyncExternalStore(subscribeTheme, readTheme, () => brand.defaultTheme);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  function pick(id: ThemeId) {
    document.documentElement.setAttribute("data-theme", id);
    try {
      localStorage.setItem(KEY, id);
    } catch {}
  }

  return (
    <div className="theme-switch" ref={root}>
      <div
        id="theme-panel"
        className="card theme-switch-panel"
        role="radiogroup"
        aria-label="網站風格"
        hidden={!open}
      >
        <p className="small muted">同一個網站，三種風格任選</p>
        {themes.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={current === t.id}
            className="theme-option"
            onClick={() => pick(t.id)}
          >
            <span className="swatch" aria-hidden="true">
              {swatches[t.id].map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
            </span>
            <span>
              {t.label}
              <small>{t.hint}</small>
            </span>
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn btn-sm theme-switch-toggle"
        aria-expanded={open}
        aria-controls="theme-panel"
        onClick={() => setOpen((o) => !o)}
        aria-label="換風格"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" />
          <circle cx="7.5" cy="11" r="1" fill="currentColor" />
          <circle cx="10" cy="7" r="1" fill="currentColor" />
          <circle cx="15" cy="7.5" r="1" fill="currentColor" />
        </svg>
        <span className="label">換風格</span>
      </button>
    </div>
  );
}
