"use server";

import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase";

export async function updateDormGallery(dormId: string, paths: string[]) {
  if (!hasSupabaseConfig()) return { ok: false as const, error: "not-configured" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false as const, error: "not-configured" };

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { ok: false as const, error: "not-authenticated" };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "super_admin") return { ok: false as const, error: "not-authorized" };

  const { error } = await supabase.rpc("manager_update_dorm_gallery", {
    p_dorm_id: dormId,
    p_gallery_images: paths,
  });
  if (error) return { ok: false as const, error: "not-authorized-or-invalid" };

  return { ok: true as const };
}
