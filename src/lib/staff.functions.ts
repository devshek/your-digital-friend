import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(32)
  .regex(/^[a-z0-9._-]+$/, "Use letters, numbers, dots, dashes or underscores");

const syntheticEmail = (username: string) => `${username}@staff.homeocare.local`;

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Public: does the clinic still need its first doctor account? */
export const getSetupStatus = createServerFn({ method: "GET" }).handler(async () => {
  const db = await admin();
  const { count } = await db.from("user_roles").select("id", { count: "exact", head: true });
  return { needsSetup: (count ?? 0) === 0 };
});

/** Public, but only works while no accounts exist. */
export const createFirstDoctor = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        fullName: z.string().trim().min(2).max(100),
        email: z.string().trim().email().max(255),
        username: usernameSchema,
        password: z.string().min(8).max(72),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const { count } = await db.from("user_roles").select("id", { count: "exact", head: true });
    if ((count ?? 0) > 0) throw new Error("The clinic is already set up. Please sign in.");
    const { data: created, error } = await db.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create account");
    const id = created.user.id;
    await db.from("profiles").insert({ id, full_name: data.fullName, username: data.username, email: data.email });
    await db.from("user_roles").insert({ user_id: id, role: "doctor" });
    await db.from("clinic_settings").update({ doctor_name: data.fullName }).eq("id", 1);
    return { ok: true };
  });

/** Public: sign in with a username. Returns session tokens without revealing the email. */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ username: usernameSchema, password: z.string().min(1).max(72) }).parse(d))
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: profile } = await db.from("profiles").select("email").eq("username", data.username).maybeSingle();
    const fail = new Error("Wrong username or password");
    if (!profile?.email) throw fail;
    const { createClient } = await import("@supabase/supabase-js");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const client = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data: res, error } = await client.auth.signInWithPassword({ email: profile.email, password: data.password });
    if (error || !res.session) throw fail;
    return { access_token: res.session.access_token, refresh_token: res.session.refresh_token };
  });

async function assertDoctor(context: { supabase: any; userId: string }) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "doctor" });
  if (!data) throw new Error("Only the doctor can manage staff");
}

export const listStaff = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profiles }, { data: roles }] = await Promise.all([
      context.supabase.from("profiles").select("id, full_name, username, email"),
      context.supabase.from("user_roles").select("user_id, role"),
    ]);
    return (roles ?? []).map((r) => {
      const p = profiles?.find((x) => x.id === r.user_id);
      const email = p?.email ?? "";
      return {
        id: r.user_id,
        name: p?.full_name ?? "",
        username: p?.username ?? "",
        email: email.endsWith("@staff.homeocare.local") ? "" : email,
        role: r.role,
      };
    });
  });

export const addStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        fullName: z.string().trim().min(2).max(100),
        username: usernameSchema,
        email: z.string().trim().email().max(255).optional().or(z.literal("")),
        password: z.string().min(8).max(72),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertDoctor(context);
    const db = await admin();
    const { data: taken } = await db.from("profiles").select("id").eq("username", data.username).maybeSingle();
    if (taken) throw new Error("That username is already taken");
    const email = data.email || syntheticEmail(data.username);
    const { data: created, error } = await db.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.fullName },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create account");
    await db.from("profiles").insert({ id: created.user.id, full_name: data.fullName, username: data.username, email });
    await db.from("user_roles").insert({ user_id: created.user.id, role: "receptionist" });
    return { ok: true };
  });

export const resetStaffPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid(), password: z.string().min(8).max(72) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertDoctor(context);
    const db = await admin();
    const { error } = await db.auth.admin.updateUserById(data.userId, { password: data.password });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const removeStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertDoctor(context);
    if (data.userId === context.userId) throw new Error("You cannot remove your own account");
    const db = await admin();
    const { error } = await db.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
