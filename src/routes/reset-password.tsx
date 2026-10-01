import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LeafMark } from "@/components/Logo";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — HomeoCare Clinic Manager" },
      { name: "description", content: "Set a new password for your HomeoCare clinic account." },
      { property: "og:title", content: "Choose a new password — HomeoCare Clinic Manager" },
      { property: "og:description", content: "Set a new password for your HomeoCare clinic account." },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="card-soft w-full max-w-sm p-8">
        <LeafMark className="h-10 w-10 text-primary" />
        <h1 className="mt-5 font-display text-2xl">Choose a new password</h1>
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const { error } = await supabase.auth.updateUser({ password });
            setBusy(false);
            if (error) {
              toast.error(error.message);
              return;
            }
            toast.success("Password updated");
            navigate({ to: "/dashboard" });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="np">New password</Label>
            <Input id="np" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" disabled={busy} className="h-11 w-full rounded-xl">
            Save password
          </Button>
        </form>
      </div>
    </div>
  );
}
