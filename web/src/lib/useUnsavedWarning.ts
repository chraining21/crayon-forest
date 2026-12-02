"use client";

import { useEffect } from "react";

/** 有還沒儲存的內容時，關分頁或重新整理前先讓瀏覽器問一聲。 */
export function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
}
