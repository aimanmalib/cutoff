"use client";
/* eslint-disable @next/next/no-img-element -- one poster at its own size */
import { useState } from "react";
import { embedUrl } from "@/lib/video";

/**
 * The YouTube player loads only after the reader asks for it: until then the page shows the poster (a frame of the
 * film) with one play button, so the home page makes no request to another site and the frame never sits blank.
 */
export function VideoFacade({
  id,
  title,
  play,
  poster,
  frame,
}: {
  id: string;
  title: string;
  play: string;
  poster: { src: string; width: number; height: number; alt: string };
  frame: string;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className={frame}>
      {playing ? (
        <iframe
          src={embedUrl(id, true)}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0"
          data-video-player
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 size-full cursor-pointer focus-visible:outline-none"
          data-video-facade
        >
          <img src={poster.src} width={poster.width} height={poster.height} alt={poster.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
          <span className="absolute bottom-4 left-4 flex items-center gap-3 rounded-full bg-primary py-2 pr-5 pl-2 font-semibold text-primary-foreground shadow-frame transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-ring motion-reduce:transition-none sm:bottom-6 sm:left-6">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-primary-foreground text-primary">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor">
                <path d="M7 4.5v15l12.5-7.5Z" />
              </svg>
            </span>
            {play}
          </span>
        </button>
      )}
    </div>
  );
}
