const STREAM_INF = '#EXT-X-STREAM-INF';

// The master playlist is written once. The media playlist under it is rewritten
// with every segment, so that file is the one whose age means "the stream is live".
export const mediaPlaylistUrl = (masterUrl: string, masterBody: string): string => {
  const variant = firstVariantUri(masterBody);
  if (!variant) return masterUrl;
  try {
    return new URL(variant, masterUrl).toString();
  } catch {
    return masterUrl;
  }
};

const firstVariantUri = (body: string): string | null => {
  const lines = body.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].startsWith(STREAM_INF)) continue;
    for (let j = i + 1; j < lines.length; j += 1) {
      const line = lines[j].trim();
      if (!line || line.startsWith('#')) continue;
      return line;
    }
  }
  return null;
};
