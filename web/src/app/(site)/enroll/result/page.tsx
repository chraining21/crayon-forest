import type { Metadata } from "next";
import { Suspense } from "react";
import { EnrollResult } from "@/components/EnrollResult";

export const metadata: Metadata = {
  title: "付款結果",
  robots: { index: false },
};

export default function EnrollResultPage() {
  return (
    <section className="section enroll">
      <div className="wrap enroll-wrap">
        <h1 className="enroll-title">付款結果</h1>
        <Suspense fallback={<p className="muted">查詢中…</p>}>
          <EnrollResult />
        </Suspense>
      </div>
    </section>
  );
}
