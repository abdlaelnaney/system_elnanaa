export type VideoSource =
  | { type: "youtube"; videoId: string }
  | { type: "direct"; url: string }
  | { type: "none" };

export function parseVideoUrl(url: string | null | undefined): VideoSource {
  const value = String(url ?? "").trim();
  if (!value) return { type: "none" };

  try {
    if (/^https?:\/\//i.test(value)) {
      const parsed = new URL(value);
      const host = parsed.hostname.replace(/^www\./, "").toLowerCase();
      let videoId = "";
      if (host === "youtu.be") videoId = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        if (parsed.pathname === "/watch") videoId = parsed.searchParams.get("v") ?? "";
        if (parsed.pathname.startsWith("/shorts/")) videoId = parsed.pathname.split("/")[2] ?? "";
        if (parsed.pathname.startsWith("/embed/")) videoId = parsed.pathname.split("/")[2] ?? "";
      }
      if (videoId) return { type: "youtube", videoId };
    }
  } catch {
    // The local/direct-video branch below still accepts relative paths.
  }

  if (value.startsWith("/") || /\.(mp4|webm)(?:\?.*)?$/i.test(value)) {
    return { type: "direct", url: value };
  }
  return { type: "none" };
}

export function getEmbedUrl(videoId: string): string {
  return `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1`;
}
