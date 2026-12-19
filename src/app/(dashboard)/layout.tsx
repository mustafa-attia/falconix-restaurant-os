import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";

export const dynamic = "force-dynamic";

export default async function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  if (ctx.user.isSuperAdmin && !ctx.membership) redirect("/super-admin");
  if (!ctx.membership || !ctx.tenant) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar
        role={ctx.membership.role}
        tenantName={ctx.tenant.name}
        locale={ctx.tenant.defaultLanguage === "AR" ? "ar" : "en"}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar userName={ctx.user.name} role={ctx.membership.role} title={ctx.tenant.name} />
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
