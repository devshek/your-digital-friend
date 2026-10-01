import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeafMark } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset password — HomeoCare Clinic Manager" },
      { name: "description", content: "Request a password reset link for your HomeoCare clinic account." },
      { property: "og:title", content: "Reset password — HomeoCare Clinic Manager" },
      { property: "og:description", content: "Request a password reset link for your HomeoCare clinic account." },
    ],
  }),
  component: ForgotPassword,
});

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm card-soft p-8"
      >
        <LeafMark className="h-10 w-10 text-primary" />
        {sent ? (
          <>
            <CheckCircle2 className="mt-5 h-8 w-8 text-success" strokeWidth={1.6} />
            <h1 className="mt-3 font-display text-2xl">Check your inbox</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              If an account exists for {email || "that address"}, we've sent a reset link.
            </p>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-display text-2xl">Reset your password</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your email and we'll send you a reset link.
            </p>
            <form
              className="mt-6 space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
                  redirectTo: `${window.location.origin}/reset-password`,
                });
                if (error) {
                  toast.error(error.message);
                  return;
                }
                setSent(true);
              }}
            >
              <div className="space-y-2">
                <Label htmlFor="fp-email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="fp-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@clinic.com"
                    className="pl-9"
                  />
                </div>
              </div>
              <Button type="submit" className="h-11 w-full rounded-xl">
                Send reset link
              </Button>
            </form>
          </>
        )}
        <Link to="/" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </motion.div>
    </div>
  );
}
