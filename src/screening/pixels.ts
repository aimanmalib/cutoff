// Counts pixels of one exact colour in decoded image data. The JRC map paints forest as one opaque colour and leaves
// everything else transparent, so an exact match is the forest signal (PRD §5.4).

export interface DecodedImage {
  width: number;
  height: number;
  channels: number;
  data: ArrayLike<number>;
}

export function countColour(img: DecodedImage, rgba: readonly [number, number, number, number]): { match: number; total: number } {
  const { width, height, channels, data } = img;
  if (channels !== 3 && channels !== 4) throw new RangeError(`unsupported channel count ${channels}`);
  const total = width * height;
  if (data.length < total * channels) throw new RangeError('image data shorter than width × height');
  let match = 0;
  for (let i = 0; i < total * channels; i += channels) {
    const alpha = channels === 4 ? data[i + 3] : 255;
    if (data[i] === rgba[0] && data[i + 1] === rgba[1] && data[i + 2] === rgba[2] && alpha === rgba[3]) match++;
  }
  return { match, total };
}
