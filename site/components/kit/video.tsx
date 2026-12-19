/* eslint-disable @next/next/no-img-element -- one poster at its own size */
import { embedUrl, youtubeId } from "@/lib/video";
import { VideoFacade } from "@/components/kit/video-facade";
import { Button } from "@/components/ui/button";

const POSTER = { src: "/video/poster.jpg", width: 1280, height: 720 };
const frame = "relative aspect-video w-full overflow-hidden rounded-xl border border-foreground bg-secondary shadow-frame";

/**
 * The demo video. `link` comes from kit.config.json `video`: a YouTube link shows the poster with a play button and
 * plays in place after the press (no-cookie host); another link shows the poster and opens it; empty shows the poster
 * and `pending` until the video is published.
 */
export function DemoVideo({
  link,
  title,
  posterAlt,
  pending,
  open,
  play,
}: {
  link: string;
  title: string;
  posterAlt: string;
  pending: string;
  open: string;
  play: string;
}) {
  const id = link ? youtubeId(link) : null;
  if (id) {
    const player = {
      src: embedUrl(id, true),
      title,
      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen",
      allowFullScreen: true,
      referrerPolicy: "strict-origin-when-cross-origin" as const,
      "data-video-player": "",
    };
    return <VideoFacade player={player} play={play} poster={{ ...POSTER, alt: posterAlt }} frame={frame} />;
  }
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
