/**
 * The demo video lives in kit.config.json `video` (an ordinary YouTube link). The page embeds it through
 * youtube-nocookie; any other link is shown as a plain link, and an empty value shows the poster with a note.
 */
const ID = /^[\w-]{11}$/;

export function youtubeId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (host === "youtu.be") id = parts[0];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    id = parts[0] === "watch" ? url.searchParams.get("v") : ["embed", "shorts", "live"].includes(parts[0] ?? "") ? parts[1] : null;
  }
  return id && ID.test(id) ? id : null;
}

/** `play` = the reader already pressed play on the poster, so the player starts at once (one press, not two). */
export function embedUrl(id: string, play = false): string {
  return `https://www.youtube-nocookie.com/embed/${id}?rel=0${play ? "&autoplay=1" : ""}`;
}
