import type { ReactNode } from "react";
import { AuthGuard } from "@/components/auth-guard";
import { TopNav } from "@/components/layout/top-nav";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGuard>
      <div className="flex min-h-screen flex-col">
        <TopNav />
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </AuthGuard>
  );
}
