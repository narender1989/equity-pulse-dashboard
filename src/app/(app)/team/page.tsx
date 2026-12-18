import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUserAndProfile } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { dateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const { user, profile } = await getUserAndProfile();
  if (!user || profile?.role !== "admin") redirect("/signals");
  return user;
}

async function invite(formData: FormData) {
  "use server";
  await requireAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = formData.get("role") === "admin" ? "admin" : "sales";
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) redirect("/team?err=Enter%20a%20valid%20email.");
  const admin = createAdminClient();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, { redirectTo: `${site}/auth/confirm?next=/set-password` });
  if (error) redirect("/team?err=" + encodeURIComponent(error.message));
  if (data.user) await admin.from("profiles").upsert({ id: data.user.id, email, role });
  revalidatePath("/team");
  redirect("/team?ok=" + encodeURIComponent(`Invite sent to ${email}.`));
}

async function setRole(formData: FormData) {
  "use server";
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  const role = formData.get("role") === "admin" ? "admin" : "sales";
  if (id === me.id) redirect("/team?err=You%20can%27t%20change%20your%20own%20role.");
  await createAdminClient().from("profiles").update({ role }).eq("id", id);
  revalidatePath("/team");
}

async function removeUser(formData: FormData) {
  "use server";
  const me = await requireAdmin();
  const id = String(formData.get("id"));
  if (id === me.id) redirect("/team?err=You%20can%27t%20remove%20yourself.");
  await createAdminClient().auth.admin.deleteUser(id);
  revalidatePath("/team");
}

export default async function TeamPage({ searchParams }: { searchParams: Promise<{ ok?: string; err?: string }> }) {
  const me = await requireAdmin();
  const { ok, err } = await searchParams;
  const { data } = await createAdminClient().from("profiles").select("id, email, role, created_at").order("created_at");
  const people = data ?? [];

  return (
    <>
      <div>
        <h1 className="h1">Team &amp; access</h1>
        <p className="mt-1 text-sm text-slate-600">Only invited people can sign in. Sales can view signals and manage the pitch list; admins can also invite and remove people.</p>
      </div>
      <form action={invite} className="card flex flex-wrap items-end gap-3 p-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Email
          <input name="email" type="email" required className="input w-72" />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Role
          <select name="role" className="input">
            <option value="sales">Sales</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button className="btn-primary">Send invite</button>
        {ok && <p className="w-full text-sm text-green-700">{ok}</p>}
        {err && <p className="w-full text-sm text-red-700">{err}</p>}
      </form>
      <div className="card overflow-x-auto">
        <table className="t min-w-[640px]">
          <thead>
            <tr>
              <th scope="col" className="w-[40%]">Email</th>
              <th scope="col">Role</th>
              <th scope="col">Added</th>
              <th scope="col" className="text-right">Remove</th>
            </tr>
          </thead>
          <tbody>
            {people.map((p) => (
              <tr key={p.id}>
                <td>{p.email}{p.id === me.id ? " (you)" : ""}</td>
                <td>
                  <form action={setRole} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={p.id} />
                    <select name="role" defaultValue={p.role} className="input !min-h-9" disabled={p.id === me.id} aria-label={`Role for ${p.email}`}>
                      <option value="sales">Sales</option>
                      <option value="admin">Admin</option>
                    </select>
                    {p.id !== me.id && <button className="btn-secondary">Save</button>}
                  </form>
                </td>
                <td>{dateTime(p.created_at)}</td>
                <td className="text-right">
                  {p.id !== me.id && (
                    <form action={removeUser}>
                      <input type="hidden" name="id" value={p.id} />
                      <button className="btn-secondary !text-red-700">Remove</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
