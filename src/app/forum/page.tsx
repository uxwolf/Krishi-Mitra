import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export const metadata = {
  title: "Forum",
};

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function ForumPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: categories }, { data: threads }] = await Promise.all([
    supabase.from("forum_categories").select("id, name, slug").order("name"),
    supabase
      .from("forum_threads")
      .select("id, title, body, created_at, author_id, category_id")
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const authorIds = [...new Set((threads ?? []).map((thread) => thread.author_id))];
  const { data: profiles } =
    authorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, display_name")
          .in("id", authorIds)
      : { data: [] as { id: string; display_name: string | null }[] };

  const profileMap = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.display_name]),
  );
  const categoryMap = new Map(
    (categories ?? []).map((category) => [category.id, category.name]),
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Forum</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Public discussions for crops, weather, pests, and market updates.
          </p>
        </div>
        {user ? (
          <Link
            href="/forum/new"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700"
          >
            New thread
          </Link>
        ) : (
          <Link
            href="/login?next=/forum/new"
            className="inline-flex h-10 items-center justify-center rounded-lg border border-zinc-300 px-4 text-sm font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-900"
          >
            Log in to post
          </Link>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {(categories ?? []).map((category) => (
          <span
            key={category.id}
            className="rounded-full border border-zinc-300 px-3 py-1 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300"
          >
            {category.name}
          </span>
        ))}
      </div>

      <section className="space-y-3">
        {(threads ?? []).length > 0 ? (
          (threads ?? []).map((thread) => (
            <article
              key={thread.id}
              className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span className="rounded-full border border-zinc-300 px-2 py-0.5 dark:border-zinc-700">
                  {categoryMap.get(thread.category_id) ?? "General"}
                </span>
                <span>
                  {profileMap.get(thread.author_id) ?? "Farmer"} •{" "}
                  {formatDate(thread.created_at)}
                </span>
              </div>
              <h2 className="text-lg font-semibold">
                <Link href={`/forum/${thread.id}`} className="hover:underline">
                  {thread.title}
                </Link>
              </h2>
              <p className="mt-1 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                {thread.body}
              </p>
            </article>
          ))
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No threads yet. Start the first discussion.
          </p>
        )}
      </section>
    </div>
  );
}
