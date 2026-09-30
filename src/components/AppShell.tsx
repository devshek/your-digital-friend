import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  CalendarClock,
  ChevronLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Receipt,
  Search,
  Settings as SettingsIcon,
  Sun,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Logo } from "@/components/Logo";
import { useHydrated } from "@/hooks/use-hydrated";
import { billTotal, can, useClinic } from "@/store/clinic";
import { cn } from "@/lib/utils";
import { formatDate, initials, inr, todayISO } from "@/lib/format";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, feature: "dashboard" },
  { to: "/patients", label: "Patients", icon: Users, feature: "patients" },
  { to: "/patients/new", label: "Register Patient", icon: UserPlus, feature: "registration" },
  { to: "/prescriptions/new", label: "Prescription", icon: Receipt, feature: "prescription" },
  { to: "/billing", label: "Billing", icon: Receipt, feature: "billing" },
  { to: "/inventory", label: "Inventory", icon: Package, feature: "inventory" },
  { to: "/follow-ups", label: "Follow-Ups", icon: CalendarClock, feature: "followUp" },
  { to: "/settings", label: "Settings", icon: SettingsIcon, feature: "settings" },
] as const;

const STEPS = [
  "Register a patient — a reg. no. like HH-0026 is generated",
  "Open the profile and record the case history",
  "Write a prescription from the inventory",
  "Stock is deducted automatically",
  "A bill is generated with your fee settings",
  "Collect payment and print the receipt",
  "Set a follow-up date — it shows on the dashboard",
];

function SidebarNav({ onNavigate, collapsed }: { onNavigate?: () => void; collapsed: boolean }) {
  const role = useClinic((s) => s.role);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav className="flex flex-col gap-1 px-3">
      {NAV.filter((n) => can(role, n.feature) !== "hidden").map((item) => {
        const active = pathname === item.to || (item.to !== "/dashboard" && pathname.startsWith(item.to + "/"));
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary-soft text-primary-soft-foreground"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            {active && <span className="absolute left-0 h-6 w-1 rounded-r-full bg-primary" />}
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.6} />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function GlobalSearch() {
  const patients = useClinic((s) => s.patients);
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const t = q.toLowerCase();
    return patients
      .filter((p) => p.name.toLowerCase().includes(t) || p.phone.includes(t) || p.regNo.toLowerCase().includes(t))
      .slice(0, 6);
  }, [q, patients]);

  return (
    <div className="relative hidden w-full max-w-sm md:block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search patients by name, phone or reg no."
        aria-label="Global patient search"
        className="rounded-xl bg-secondary/60 pl-9"
      />
      {results.length > 0 && (
        <div className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border bg-popover shadow-lg">
          {results.map((p) => (
            <button
              key={p.id}
              onClick={() => {
                setQ("");
                navigate({ to: "/patients/$id", params: { id: p.id } });
              }}
              className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-sm hover:bg-secondary"
            >
              <Avatar className="h-7 w-7">
                <AvatarFallback className="bg-primary-soft text-[11px] text-primary-soft-foreground">
                  {initials(p.name)}
                </AvatarFallback>
              </Avatar>
              <span className="flex-1 truncate">{p.name}</span>
              <span className="text-xs text-muted-foreground">{p.regNo}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { followUps, bills, medicines, settings, patients } = useClinic();
  const today = todayISO();
  const dueToday = followUps.filter((f) => f.status === "Pending" && f.dueDate === today);
  const pendingBills = bills.filter((b) => b.status !== "Paid").slice(0, 3);
  const lowStock = medicines.filter((m) => m.stock < settings.lowStockThreshold);
  const count = dueToday.length + lowStock.length;
  const nameOf = (id: string) => patients.find((p) => p.id === id)?.name ?? "Patient";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative rounded-xl" aria-label="Notifications">
          <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} />
          {count > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold text-destructive-foreground">
              {count}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="border-b px-4 py-3 text-sm font-semibold">Notifications</div>
        <div className="max-h-80 overflow-auto p-2 text-sm">
          {dueToday.map((f) => (
            <div key={f.id} className="rounded-lg px-2 py-2 hover:bg-secondary">
              <p className="font-medium">Follow-up due today</p>
              <p className="text-xs text-muted-foreground">
                {nameOf(f.patientId)} — {f.reason}
              </p>
            </div>
          ))}
          {lowStock.slice(0, 4).map((m) => (
            <div key={m.id} className="rounded-lg px-2 py-2 hover:bg-secondary">
              <p className="font-medium text-destructive">Low stock: {m.name}</p>
              <p className="text-xs text-muted-foreground">{m.stock} units remaining</p>
            </div>
          ))}
          {pendingBills.map((b) => (
            <div key={b.id} className="rounded-lg px-2 py-2 hover:bg-secondary">
              <p className="font-medium">Payment {b.status.toLowerCase()}</p>
              <p className="text-xs text-muted-foreground">
                {b.invoiceNo} · {inr(billTotal(b) - b.amountReceived)} · {formatDate(b.date)}
              </p>
            </div>
          ))}
          {count === 0 && pendingBills.length === 0 && (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">You're all caught up.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function DemoBanner() {
  const dismissed = useClinic((s) => s.demoBannerDismissed);
  const dismiss = useClinic((s) => s.dismissBanner);
  const [step, setStep] = useState(0);
  if (dismissed) return null;
  return (
    <div className="no-print flex flex-wrap items-center gap-3 border-b border-gold/30 bg-gold-soft px-4 py-2.5 text-sm text-gold-foreground md:px-8">
      <Badge className="bg-gold text-gold-foreground hover:bg-gold">Demo Mode</Badge>
      <span className="flex-1 min-w-[12rem]">
        Step {step + 1} of 7 — {STEPS[step]}
      </span>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="ghost"
          className="h-7"
          onClick={() => setStep((s) => (s - 1 + STEPS.length) % STEPS.length)}
        >
          Back
        </Button>
        <Button size="sm" variant="ghost" className="h-7" onClick={() => setStep((s) => (s + 1) % STEPS.length)}>
          Next
        </Button>
        <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Dismiss demo guide" onClick={dismiss}>
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const { role, loggedIn, setRole, logout, dark, toggleDark, staff } = useClinic();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Logo />
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <Logo />
        <p className="text-sm text-muted-foreground">Please sign in to view the clinic workspace.</p>
        <Button onClick={() => navigate({ to: "/" })}>Go to login</Button>
      </div>
    );
  }

  const me = staff.find((s) => s.role === role) ?? staff[0]!;

  return (
    <div className="flex min-h-screen bg-background">
      <aside
        className={cn(
          "no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r bg-sidebar py-5 transition-[width] duration-300 lg:flex",
          collapsed ? "w-[76px]" : "w-64",
        )}
      >
        <div className="mb-6 flex items-center justify-between px-4">
          <Logo compact={collapsed} />
          {!collapsed && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              aria-label="Collapse sidebar"
              onClick={() => setCollapsed(true)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>
        <SidebarNav collapsed={collapsed} />
        <div className="mt-auto px-3">
          {collapsed && (
            <Button variant="ghost" className="w-full" aria-label="Expand sidebar" onClick={() => setCollapsed(false)}>
              <Menu className="h-4 w-4" />
            </Button>
          )}
          {!collapsed && (
            <div className="rounded-xl bg-primary-soft p-3 text-xs text-primary-soft-foreground">
              <p className="font-semibold">Front-end demo</p>
              <p className="mt-1 opacity-80">All data lives in your browser session.</p>
            </div>
          )}
        </div>
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 pt-6">
          <div className="mb-6 px-5">
            <Logo />
          </div>
          <SidebarNav collapsed={false} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-40 flex h-16 items-center gap-3 border-b bg-background/85 px-4 backdrop-blur md:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden items-center gap-1 rounded-xl bg-secondary p-1 sm:flex">
              {(["doctor", "receptionist"] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => {
                    setRole(r);
                    if (r === "receptionist" && ["/settings", "/prescriptions/new"].some((p) => pathname.startsWith(p)))
                      navigate({ to: "/dashboard" });
                  }}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                    role === r ? "bg-card text-primary shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r}
                </button>
              ))}
            </div>
            <Button variant="ghost" size="icon" className="rounded-xl" aria-label="Toggle theme" onClick={toggleDark}>
              {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
            </Button>
            <Notifications />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-secondary" aria-label="User menu">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary text-xs text-primary-foreground">
                      {initials(me.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-xs font-semibold">{me.name}</span>
                    <span className="block text-[11px] capitalize text-muted-foreground">{role}</span>
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="flex items-center justify-between">
                  {me.name}
                  <Badge variant="secondary" className="capitalize">
                    {role}
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setRole(role === "doctor" ? "receptionist" : "doctor")}>
                  Switch to {role === "doctor" ? "Receptionist" : "Doctor"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    logout();
                    navigate({ to: "/" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <DemoBanner />

        <AnimatePresence mode="wait">
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="flex-1 px-4 py-6 md:px-8 md:py-8"
          >
            {children}
          </motion.main>
        </AnimatePresence>
      </div>
    </div>
  );
}

export function PageTitle({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
