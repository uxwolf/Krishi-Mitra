import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createThread } from "./actions";

export const metadata = {
  title: "New Forum Thread",
};

export default async function NewThreadPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/forum/new");
  }

  const { data: categories, error: categoriesError } = await supabase
    .from("forum_categories")
    .select("id, name")
    .order("name", { ascending: true });

  const query = await searchParams;
  const hasError = query.error;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-5 px-4 py-10">
      <div className="space-y-2">
        <Link
          href="/forum"
          className="text-sm text-emerald-700 hover:underline dark:text-emerald-400"
        >
          ← Back to forum
        </Link>
        <h1 className="text-2xl font-semibold tracking-tight">Create thread</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Ask your question clearly so other farmers can help quickly.
        </p>
      </div>

      {hasError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          Unable to create thread. Check fields and try again.
        </p>
      ) : null}
      {categoriesError ? (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
          Could not load forum categories. Please run `002_forum.sql` in Supabase
          and refresh this page.
        </p>
      ) : null}

      <form
        action={createThread}
        className="space-y-4 rounded-xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900/60"
      >
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Category</span>
          <select
            name="categoryId"
            required
            defaultValue=""
            className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
          >
            <option value="" disabled>
              Select a category
            </option>
            {(categories ?? []).map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        {(categories ?? []).length === 0 ? (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            No categories found. Run `002_forum.sql` in Supabase SQL editor to
            seed defaults.
          </p>
        ) : null}

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Title</span>
          <input
            name="title"
            required
            minLength={5}
            maxLength={120}
            placeholder="e.g. Best way to control aphids in okra?"
            className="h-10 rounded-lg border border-zinc-300 bg-white px-3 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium">Details</span>
          <textarea
            name="body"
            required
            minLength={10}
            rows={8}
            placeholder="Share crop stage, symptoms, weather, and what you already tried."
            className="rounded-lg border border-zinc-300 bg-white px-3 py-2 dark:border-zinc-700 dark:bg-zinc-900"
          />
        </label>

        <button
          type="submit"
          disabled={(categories ?? []).length === 0}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Publish thread
        </button>
      </form>
    </div>
  );
}
