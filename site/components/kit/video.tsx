/* eslint-disable @next/next/no-img-element -- one poster at its own size */
import { embedUrl, youtubeId } from "@/lib/video";
import { Button } from "@/components/ui/button";

const POSTER = { src: "/video/poster.jpg", width: 1280, height: 720 };
const frame = "relative aspect-video w-full overflow-hidden rounded-xl border border-foreground bg-secondary shadow-frame";

/**
 * The demo video, embedded. `link` comes from kit.config.json `video`: a YouTube link plays in place (no-cookie host);
 * another link shows the poster and opens it; empty shows the poster and `pending` until the video is published.
 */
export function DemoVideo({ link, title, posterAlt, pending, open }: { link: string; title: string; posterAlt: string; pending: string; open: string }) {
  const id = link ? youtubeId(link) : null;
  if (id)
    return (
      <div className={frame}>
        <iframe
          src={embedUrl(id)}
          title={title}
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
          data-video-player
        />
      </div>
    );
  return (
    <figure className="flex flex-col gap-3" data-video-poster>
      <div className={frame}>
        <img {...POSTER} alt={posterAlt} loading="lazy" className="absolute inset-0 size-full object-cover" />
      </div>
      {link ? (
        <Button asChild size="lg" variant="outline" className="self-start max-sm:w-full">
          <a href={link}>{open}</a>
        </Button>
      ) : (
        <figcaption className="text-muted-foreground">{pending}</figcaption>
      )}
    </figure>
  );
}
