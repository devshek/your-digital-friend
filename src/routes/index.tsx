import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { Lock, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeafMark } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { createFirstDoctor, getSetupStatus, signInWithUsername } from "@/lib/staff.functions";
import { useClinic } from "@/store/clinic";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — HomeoCare Clinic Manager" },
      { name: "description", content: "Staff sign-in for the HomeoCare homeopathy clinic manager." },
      { property: "og:title", content: "Sign in — HomeoCare Clinic Manager" },
      { property: "og:description", content: "Staff sign-in for the HomeoCare homeopathy clinic manager." },
    ],
  }),
  component: LoginPage,
});

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

function LoginPage() {
  const navigate = useNavigate();
  const { loggedIn, loaded } = useClinic();
  const status = useServerFn(getSetupStatus);
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null);

  useEffect(() => {
    status().then((r) => setNeedsSetup(r.needsSetup)).catch(() => setNeedsSetup(false));
  }, [status]);

  useEffect(() => {
    if (loaded && loggedIn) navigate({ to: "/dashboard", replace: true });
  }, [loaded, loggedIn, navigate]);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="leaf-bg relative hidden flex-col justify-between overflow-hidden p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <LeafMark className="h-11 w-11 text-primary-foreground" />
          <span className="font-display text-2xl">HomeoCare Clinic</span>
        </div>
        <div className="max-w-md">
          <h1 className="font-display text-5xl leading-tight text-primary-foreground">Gentle care, precisely managed.</h1>
          <p className="mt-5 text-base text-primary-foreground/80">
            Patients, case histories, prescriptions, billing, inventory and follow-ups — the whole practice in one calm
            workspace.
          </p>
        </div>
        <p className="text-xs text-primary-foreground/60">Staff access only</p>
      </div>

      <div className="flex items-center justify-center bg-background px-6 py-12">
        <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <div className="lg:hidden">
            <LeafMark className="h-10 w-10 text-primary" />
          </div>
          {needsSetup === null ? (
            <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
          ) : needsSetup ? (
            <SetupForm onDone={() => setNeedsSetup(false)} />
          ) : (
            <SignInForm />
          )}
        </motion.div>
      </div>
    </div>
  );
}

function SignInForm() {
  const byUsername = useServerFn(signInWithUsername);
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <>
      <h2 className="mt-4 font-display text-3xl">Welcome back</h2>
      <p className="mt-1 text-sm text-muted-foreground">Sign in with your email or username.</p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            if (id.includes("@")) {
              const { error } = await supabase.auth.signInWithPassword({ email: id.trim(), password });
              if (error) throw new Error("Wrong email or password");
            } else {
              const tokens = await byUsername({ data: { username: id.trim(), password } });
              const { error } = await supabase.auth.setSession(tokens);
              if (error) throw error;
            }
            toast.success("Signed in");
          } catch (err) {
            toast.error(errMsg(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="space-y-2">
          <Label htmlFor="id">Email or username</Label>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="id" required autoComplete="username" value={id} onChange={(e) => setId(e.target.value)} className="pl-9" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-xs font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-8 text-xs text-muted-foreground">New staff accounts are created by the doctor in Settings.</p>
    </>
  );
}

function SetupForm({ onDone }: { onDone: () => void }) {
  const create = useServerFn(createFirstDoctor);
  const [f, setF] = useState({ fullName: "", email: "", username: "", password: "" });
  const [busy, setBusy] = useState(false);

  return (
    <>
      <h2 className="mt-4 font-display text-3xl">Set up your clinic</h2>
      <p className="mt-1 text-sm text-muted-foreground">Create the doctor account. This only happens once.</p>
      <form
        className="mt-8 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await create({ data: f });
            const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
            if (error) throw error;
            toast.success("Clinic set up — welcome!");
            onDone();
          } catch (err) {
            toast.error(errMsg(err));
          } finally {
            setBusy(false);
          }
        }}
      >
        {(
          [
            ["fullName", "Full name (e.g. Dr. Ananya Raghavan)", "text"],
            ["email", "Email", "email"],
            ["username", "Username", "text"],
            ["password", "Password (8+ characters)", "password"],
          ] as const
        ).map(([k, label, type]) => (
          <div key={k} className="space-y-2">
            <Label htmlFor={k}>{label}</Label>
            <Input
              id={k}
              type={type}
              required
              minLength={k === "password" ? 8 : undefined}
              value={f[k]}
              onChange={(e) => setF({ ...f, [k]: e.target.value })}
            />
          </div>
        ))}
        <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl">
          {busy ? "Creating…" : "Create doctor account"}
        </Button>
      </form>
    </>
  );
}
