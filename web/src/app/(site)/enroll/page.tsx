import type { Metadata } from "next";
import { Suspense } from "react";
import { EnrollWizard } from "@/components/EnrollWizard";

export const metadata: Metadata = {
  title: "線上報名",
  description: "選年紀、選課程和方案，線上付款，LINE 收到報名成功通知。",
};

export default function EnrollPage() {
  return (
    <section className="section enroll">
      <div className="wrap enroll-wrap">
        <h1 className="enroll-title">線上報名</h1>
        <Suspense fallback={<p className="muted">載入報名表…</p>}>
          <EnrollWizard />
        </Suspense>
      </div>
    </section>
  );
}
