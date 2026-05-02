import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createComment } from "./actions";

export const metadata = {
  title: "Forum Thread",
};

function formatTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function ThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: thread } = await supabase
    .from("forum_threads")
    .select("id, title, body, created_at, author_id, category_id")
    .eq("id", id)
    .single();

  if (!thread) {
    notFound();
  }

  const [{ data: category }, { data: authorProfile }, { data: comments }] =
    await Promise.all([
      supabase
        .from("forum_categories")
        .select("name")
        .eq("id", thread.category_id)
        .single(),
      supabase
        .from("profiles")
        .select("display_name")
        .eq("id", thread.author_id)
        .single(),
      supabase
        .from("forum_comments")
        .select("id, body, created_at, author_id")
        .eq("thread_id", id)
        .order("created_at", { ascending: true }),
    ]);

  const commentAuthorIds = [
    ...new Set((comments ?? []).map((comment) => comment.author_id)),
  ];

  const { data: commentProfiles } =
    commentAuthorIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, display_name")
          .in("id", commentAuthorIds)
      : { data: [] as { id: string; display_name: string | null }[] };

  const profileMap = new Map(
    (commentProfiles ?? []).map((profile) => [profile.id, profile.display_name]),
  );

  const commentAction = createComment.bind(null, id);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-10">
      <div className="space-y-2">
        <Link
          href="/forum"
          className="text-sm text-emerald-700 hover:underline dark:text-emerald-400"
        >
          ← Back to forum
        </Link>
        <span className="inline-flex w-fit rounded-full border border-zinc-300 px-2 py-1 text-xs text-zinc-700 dark:border-zinc-700 dark:text-zinc-300">
          {category?.name ?? "General"}
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">{thread.title}</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Started by {authorProfile?.display_name ?? "Farmer"} on{" "}
          {formatTime(thread.created_at)}
        </p>
      </div>

      <article className="whitespace-pre-wrap rounded-xl border border-zinc-200 bg-white p-5 text-sm leading-relaxed text-zinc-700 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-200">
        {thread.body}
      </article>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Replies ({comments?.length ?? 0})</h2>

        {(comments ?? []).length > 0 ? (
          <div className="space-y-3">
            {(comments ?? []).map((comment) => (
              <article
                key={comment.id}
                className="rounded-xl border border-zinc-200 bg-white p-4 text-sm shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60"
              >
                <p className="whitespace-pre-wrap text-zinc-700 dark:text-zinc-200">
                  {comment.body}
                </p>
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                  {profileMap.get(comment.author_id) ?? "Farmer"} •{" "}
                  {formatTime(comment.created_at)}
                </p>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            No replies yet. Be the first to help.
          </p>
        )}
      </section>

      {query.error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          Could not post your reply. Please try again.
        </p>
      ) : null}

      {user ? (
        <form
          action={commentAction}
          className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60"
        >
          <label className="text-sm font-medium">Add a reply</label>
          <textarea
            name="body"
            required
            minLength={2}
            rows={5}
            placeholder="Share your advice..."
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Post reply
          </button>
        </form>
      ) : (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/60 dark:text-zinc-300">
          <Link
            href={`/login?next=/forum/${id}`}
            className="font-medium text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Log in
          </Link>{" "}
          to post a reply.
        </p>
      )}
    </div>
  );
}
