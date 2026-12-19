import { logoutAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Bell } from "lucide-react";

export function Topbar({
  userName,
  role,
  title,
}: {
  userName: string;
  role: string;
  title: string;
}) {
  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:px-8">
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-400">FalconiX Restaurant OS</p>
        <h1 className="text-lg font-semibold text-navy-900">{title}</h1>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden sm:flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600">
          <Bell className="h-3.5 w-3.5" />
          {role}
        </span>
        <span className="text-sm font-medium">{userName}</span>
        <form action={logoutAction}>
          <Button variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </header>
  );
}
