// Embedded videos (src/components/Video.astro): which hosts are supported, and what
// their oEmbed says at build. A plain TS module, so the CSP and Permissions-Policy
// (src/headers/headers.config.ts) and the image config (astro.config.mjs) can import
// the hosts.

export type VideoHost = "youtube" | "vimeo";

/** The players, allowed in frame-src and to autoplay, go fullscreen and so on. */
export const VIDEO_PLAYER_ORIGINS = [
  "https://www.youtube-nocookie.com",
  "https://player.vimeo.com",
];

/** Thumbnail hosts, fetched and optimized at build, so visitors never load them. */
export const VIDEO_THUMBNAIL_HOSTS = ["i.ytimg.com", "i.vimeocdn.com"];

export const VIDEO_CSP: Record<string, string[]> = { "frame-src": VIDEO_PLAYER_ORIGINS };

export interface VideoInfo {
  host: VideoHost;
  id: string;
  /** The video's page on its host: the no-JavaScript fallback link. */
  watchUrl: string;
  /** The player, loaded on click. */
  embedUrl: string;
  title: string;
  author: { name: string; url: string };
  thumbnailUrl: string;
  /** ISO 8601, when the host's oEmbed gives it (Vimeo); YouTube's doesn't. */
  uploadDate?: string;
  /** ISO 8601 duration, when the host gives it (Vimeo). */
  duration?: string;
}

/** The host and video id of a YouTube or Vimeo URL, or undefined. */
export function parseVideoUrl(url: string): { host: VideoHost; id: string } | undefined {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return undefined;
  }
  const host = u.hostname.replace(/^(www|m)\./, "");
  if (host === "youtu.be") return idOf("youtube", u.pathname.slice(1));
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const id =
      u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/]+)/)?.[1];
    return idOf("youtube", id);
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    return idOf("vimeo", u.pathname.match(/(\d+)\/?$/)?.[1]);
  }
  return undefined;
}

const idOf = (host: VideoHost, id: string | null | undefined) =>
  id && /^[\w-]+$/.test(id) ? { host, id } : undefined;

/** Seconds as an ISO 8601 duration, e.g. 62 → PT1M2S. */
export function isoDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

interface OEmbed {
  title: string;
  author_name: string;
  author_url: string;
  thumbnail_url: string;
  upload_date?: string;
  duration?: number;
}

// A hung host fails the build with a named video instead of stalling it.
const TIMEOUT_MS = 15_000;

// One request per video per build, however many times it renders.
const cache = new Map<string, Promise<VideoInfo>>();

/** The video's facts from its host's oEmbed. Fails the build on a bad URL or response. */
export function videoInfo(url: string): Promise<VideoInfo> {
  const parsed = parseVideoUrl(url);
  if (!parsed) throw new Error(`Video: ${url} isn't a YouTube or Vimeo video URL`);
  const key = `${parsed.host}:${parsed.id}`;
  let info = cache.get(key);
  if (!info) {
    // A failure isn't cached, so the dev server retries on the next render.
    info = load(parsed.host, parsed.id).catch((error: unknown) => {
      cache.delete(key);
      throw error;
    });
    cache.set(key, info);
  }
  return info;
}

async function load(host: VideoHost, id: string): Promise<VideoInfo> {
  const watchUrl =
    host === "youtube" ? `https://www.youtube.com/watch?v=${id}` : `https://vimeo.com/${id}`;
  const endpoint =
    host === "youtube"
      ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`
      : `https://vimeo.com/api/oembed.json?width=1280&url=${encodeURIComponent(watchUrl)}`;
  const response = await fetch(endpoint, { signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(
    (error: unknown) => {
      throw new Error(`Video: ${host} oEmbed failed for ${watchUrl}: ${(error as Error).message}`);
    },
  );
  if (!response.ok) {
    throw new Error(`Video: ${host} oEmbed returned ${response.status} for ${watchUrl}`);
  }
  const data = (await response.json()) as OEmbed;
  return {
    host,
    id,
    watchUrl,
    embedUrl:
      host === "youtube"
        ? `https://www.youtube-nocookie.com/embed/${id}`
        : `https://player.vimeo.com/video/${id}`,
    title: data.title,
    author: { name: data.author_name, url: data.author_url },
    // YouTube's oEmbed thumbnail is 4:3 with letterboxing; the 16:9 one is maxresdefault.
    thumbnailUrl:
      host === "youtube" ? await youtubeThumbnail(id) : data.thumbnail_url.replace(/\?.*$/, ""),
    uploadDate: data.upload_date?.replace(" ", "T"),
    duration: data.duration ? isoDuration(data.duration) : undefined,
  };
}

async function youtubeThumbnail(id: string): Promise<string> {
  const maxres = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const head = await fetch(maxres, { method: "HEAD", signal: AbortSignal.timeout(TIMEOUT_MS) });
  return head.ok ? maxres : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}
