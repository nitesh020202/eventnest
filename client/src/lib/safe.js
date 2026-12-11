// Organizers type links into the page builder. React escapes text, but it
// will happily render href="javascript:...", so every link goes through this.
export function safeUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const value = url.trim();
  if (value.startsWith('/uploads/')) return value;
  try {
    const parsed = new URL(value);
    return ['http:', 'https:'].includes(parsed.protocol) ? parsed.href : null;
  } catch {
    return null;
  }
}

// Turns a YouTube or Vimeo link into an embeddable URL, or null
export function videoEmbedUrl(url) {
  const safe = safeUrl(url);
  if (!safe) return null;
  const yt = safe.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = safe.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

// Picks black or white text depending on how light the background is
export function readableText(hex) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#0f172a' : '#ffffff';
}
