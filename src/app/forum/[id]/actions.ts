"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function createComment(threadId: string, formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=/forum/${threadId}`);
  }

  const body = String(formData.get("body") ?? "").trim();
  if (!body) {
    redirect(`/forum/${threadId}?error=missing_comment`);
  }

  const { error } = await supabase.from("forum_comments").insert({
    thread_id: threadId,
    author_id: user.id,
    body,
  });

  if (error) {
    redirect(`/forum/${threadId}?error=comment_failed`);
  }

  revalidatePath(`/forum/${threadId}`);
  redirect(`/forum/${threadId}`);
}
