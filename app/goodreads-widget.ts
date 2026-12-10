import { load } from "cheerio/slim";
import type { BookReview } from "./personal-feeds";

/** Read the widget's string payload as data; never execute Goodreads' script. */
export function parseGoodreadsReviews(source: string): BookReview[] {
  const match = source.match(/\bvar\s+widget_code\s*=\s*'((?:\\[\s\S]|[^'\\])*)'/);
  if (!match) throw new Error("Goodreads widget has no review payload");
  const html = match[1].replace(/\\(u[\da-fA-F]{4}|x[\da-fA-F]{2}|[\s\S])/g, (_, escape: string) => {
    if (escape.startsWith("u") || escape.startsWith("x")) return String.fromCharCode(parseInt(escape.slice(1), 16));
    const characters: Record<string, string> = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", v: "\v", "0": "\0" };
    return characters[escape] ?? escape;
  });
  const $ = load(html);
  const reviews: BookReview[] = [];
  $('[class^="gr_custom_each_container_"]').each((_, element) => {
    const item = $(element);
    const link = item.find('[class^="gr_custom_title_"] a').first();
    const title = link.text().trim();
    const body = item.find('[class^="gr_custom_review_"]').first().clone();
    body.find("br").replaceWith("\n");
    const review = body.text().trim();
    if (!title || !review) return; // Ratings without written reviews aren't reviews.
    let url: URL;
    try {
      url = new URL(link.attr("href") ?? "");
    } catch {
      return;
    }
    if (url.protocol !== "https:" || url.hostname !== "www.goodreads.com" || !/^\/review\/show\/\d+$/.test(url.pathname)) return;
    url.search = "";
    if (reviews.some((entry) => entry.url === url.href)) return;
    const stars = item.find('[class^="gr_custom_rating_"] img').filter((_, image) => /star_active\.png(?:\?|$)/.test($(image).attr("src") ?? "")).length;
    reviews.push({
      title,
      author: item.find('[class^="gr_custom_author_"] a').text().trim(),
      url: url.href,
      rating: stars > 0 && stars <= 5 ? stars : null,
      review,
      reviewedAt: null, // The public widget supplies its order, but no dates.
    });
  });
  return reviews.slice(0, 3);
}
