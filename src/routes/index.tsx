import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Leaf, Lock, Mail, Stethoscope, UserRound } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeafMark } from "@/components/Logo";
import { useClinic } from "@/store/clinic";
import type { Role } from "@/data/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — HomeoCare Clinic Manager" },
      {
        name: "description",
        content: "Sign in to the HomeoCare Clinic Manager demo as a doctor or receptionist.",
      },
      { property: "og:title", content: "Sign in — HomeoCare Clinic Manager" },
      {
        property: "og:description",
        content: "Sign in to the HomeoCare Clinic Manager demo as a doctor or receptionist.",
      },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const login = useClinic((s) => s.login);
  const navigate = useNavigate();
  const [email, setEmail] = useState("doctor@homeocare.in");
  const [password, setPassword] = useState("demo1234");

  const signIn = (role: Role) => {
    login(role);
    toast.success(`Signed in as ${role === "doctor" ? "Doctor" : "Receptionist"}`);
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="leaf-bg relative hidden flex-col justify-between overflow-hidden p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-3">
          <LeafMark className="h-11 w-11 text-primary-foreground" />
          <span className="font-display text-2xl">HomeoCare Clinic</span>
        </div>
        <div className="max-w-md">
          <h1 className="font-display text-5xl leading-tight text-primary-foreground">
            Gentle care, precisely managed.
          </h1>
          <p className="mt-5 text-base text-primary-foreground/80">
            Patients, case histories, prescriptions, billing, inventory and follow-ups — the whole practice in one
            calm workspace.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-4 text-primary-foreground/85">
            {[
              ["25", "Patients"],
              ["30", "Medicines"],
              ["7", "Step workflow"],
            ].map(([n, l]) => (
              <div key={l}>
                <p className="font-display text-3xl">{n}</p>
                <p className="text-xs uppercase tracking-widest opacity-75">{l}</p>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-primary-foreground/60">Front-end demo · no real patient data</p>
      </div>

      <div className="flex items-center justify-center bg-background px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden">
            <LeafMark className="h-10 w-10 text-primary" />
          </div>
          <h2 className="mt-4 font-display text-3xl">Welcome back</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sign in to continue to your clinic workspace.</p>

          <form
            className="mt-8 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              signIn(email.startsWith("reception") ? "receptionist" : "doctor");
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} className="pl-9" />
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
            <Button type="submit" className="h-11 w-full rounded-xl">
              Sign in
            </Button>
          </form>

          <div className="my-6 flex items-center gap-3 text-xs uppercase tracking-widest text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> quick demo login <span className="h-px flex-1 bg-border" />
          </div>

          <div className="grid gap-3">
            <Button variant="outline" className="h-11 justify-start rounded-xl" onClick={() => signIn("doctor")}>
              <Stethoscope className="mr-2 h-4 w-4" /> Login as Doctor
            </Button>
            <Button variant="outline" className="h-11 justify-start rounded-xl" onClick={() => signIn("receptionist")}>
              <UserRound className="mr-2 h-4 w-4" /> Login as Receptionist
            </Button>
          </div>

          <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
            <Leaf className="h-3.5 w-3.5 text-primary" /> Demo only — no data leaves your browser.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
