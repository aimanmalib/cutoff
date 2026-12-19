// The demo video link in kit.config.json → the embedded player (lib/video.ts).
import { test } from "node:test";
import assert from "node:assert/strict";
import { embedUrl, youtubeId } from "../lib/video.ts";

const id = "aB3_dE-9xYz";

test("every common YouTube link form gives the video id", () => {
  for (const link of [
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?si=share`,
    `https://www.youtube.com/watch?v=${id}&t=10s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
  ])
    assert.equal(youtubeId(link), id, link);
});

test("empty, broken or non-YouTube links are not embedded", () => {
  for (const link of ["", "not a url", "https://vimeo.com/123456", "https://youtube.com/watch?v=short", "https://evil.example/youtu.be/" + id])
    assert.equal(youtubeId(link), null, link);
});

test("the player uses the no-cookie host", () => {
  assert.equal(embedUrl(id), `https://www.youtube-nocookie.com/embed/${id}?rel=0`);
});

test("after the reader presses play on the poster, the player starts without a second press", () => {
  assert.equal(embedUrl(id, true), `https://www.youtube-nocookie.com/embed/${id}?rel=0&autoplay=1`);
});
