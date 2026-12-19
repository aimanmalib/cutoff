"use client";
/* eslint-disable @next/next/no-img-element -- one poster at its own size */
import { useState, type IframeHTMLAttributes } from "react";

/**
 * The YouTube player loads only after the reader asks for it: until then the page shows the poster (a frame of the
 * film) with one play button, so the home page makes no request to another site and the frame never sits blank.
 * The player's attributes come from the server component (video.tsx): this script, which the waiting page also names,
 * carries nothing of the closed site (tests/e2e/launch.spec.ts scans it).
 */
export function VideoFacade({
  player,
  play,
  poster,
  frame,
}: {
  player: IframeHTMLAttributes<HTMLIFrameElement>;
  play: string;
  poster: { src: string; width: number; height: number; alt: string };
  frame: string;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className={frame}>
      {playing ? (
        <iframe {...player} className="absolute inset-0 size-full border-0" />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 size-full cursor-pointer focus-visible:outline-none"
          data-video-facade
        >
          <img src={poster.src} width={poster.width} height={poster.height} alt={poster.alt} loading="lazy" className="absolute inset-0 size-full object-cover" />
          {/* Below sm only the round button shows, so the poster stays readable on a phone; the words stay for screen readers. */}
          <span className="absolute bottom-3 left-3 flex items-center gap-3 rounded-full bg-primary p-1.5 font-semibold text-primary-foreground shadow-frame transition-transform group-hover:scale-105 group-focus-visible:ring-4 group-focus-visible:ring-ring motion-reduce:transition-none sm:bottom-6 sm:left-6 sm:py-2 sm:pr-5 sm:pl-2">
            <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-primary-foreground text-primary">
              <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor">
                <path d="M7 4.5v15l12.5-7.5Z" />
              </svg>
            </span>
            <span className="max-sm:sr-only">{play}</span>
          </span>
        </button>
      )}
    </div>
  );
}
