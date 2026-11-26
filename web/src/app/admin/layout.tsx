import type { Metadata } from "next";
import { AdminGate } from "@/components/admin/AdminGate";
import { AdminNav } from "@/components/admin/AdminNav";
import "./admin.css";

export const metadata: Metadata = {
  title: "老闆後台",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="admin">
      <AdminNav />
      <main id="main" className="admin-main">
        <AdminGate>{children}</AdminGate>
      </main>
    </div>
  );
}
