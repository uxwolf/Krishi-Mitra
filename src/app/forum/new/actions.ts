"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createThread(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/forum/new");
  }

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const categoryId = Number(formData.get("categoryId"));

  if (!title || !body || !Number.isFinite(categoryId)) {
    redirect("/forum/new?error=missing_fields");
  }

  const { data, error } = await supabase
    .from("forum_threads")
    .insert({
      title,
      body,
      category_id: categoryId,
      author_id: user.id,
    })
    .select("id")
    .single();

  if (error || !data) {
    redirect("/forum/new?error=create_failed");
  }

  revalidatePath("/forum");
  redirect(`/forum/${data.id}`);
}
