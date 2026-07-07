import Link from "next/link";
import { Stethoscope, LayoutDashboard, BookOpen, History } from "lucide-react";
import { AppAuthControls } from "@/components/auth-controls";
import { ThemeToggle } from "@/components/theme-toggle";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/60 bg-background/75 backdrop-blur-xl sticky top-0 z-30">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-aurora text-white">
              <Stethoscope className="h-4 w-4" />
            </span>
            forGenMed
          </Link>
          {/* Visible at every width — below md there was NO way to reach these. */}
          <nav className="flex items-center gap-0.5 sm:gap-1 text-sm">
            <NavLink href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />}>
              <span className="hidden sm:inline">Dashboard</span>
            </NavLink>
            <NavLink href="/cases" icon={<BookOpen className="h-4 w-4" />}>
              <span className="hidden sm:inline">Cases</span>
            </NavLink>
            <NavLink href="/attempts" icon={<History className="h-4 w-4" />}>
              <span className="hidden sm:inline">History</span>
            </NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AppAuthControls />
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
    </div>
  );
}

function NavLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={href.replace("/", "")}
      className="flex items-center gap-2 px-2.5 sm:px-3 py-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
    >
      {icon}
      {children}
    </Link>
  );
}
