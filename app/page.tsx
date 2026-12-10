import { Cover } from "./cover";
import { Issues } from "./issues";
import { CursorFollower } from "./cursor";
import { Grain } from "./grain";
import { getSubstackPosts } from "./substack";
import { getBooks, getFilms, getBookReviews } from "./personal-feeds";

export default async function Home() {
  const [posts, books, films, bookReviews] = await Promise.all([getSubstackPosts(), getBooks(), getFilms(), getBookReviews()]);
  return (
    // The letter reveal moves content on reload. Keep the browser from using
    // those animated elements as anchors and scrolling to compensate.
    <main className="flex min-h-screen flex-col bg-oxblood [overflow-anchor:none]">
      <Cover posts={posts} />
      <Issues books={books} films={films} bookReviews={bookReviews} />
      <Grain />
      <CursorFollower />
    </main>
  );
}
