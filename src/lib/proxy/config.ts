export type ProxyEngine = "scramjet" | "ultraviolet";

export type SearchEngineId = "duckduckgo" | "google" | "brave" | "bing";

export interface ProxySettings {
  engine: ProxyEngine;
  searchEngine: SearchEngineId;
  wispUrl: string;
}

export interface ProxyTab {
  id: string;
  title: string;
  url: string | null;
  engine: ProxyEngine;
  loading: boolean;
}

export interface QuickLink {
  name: string;
  url: string;
  tag: string;
}

export const SEARCH_ENGINES: Record<
  SearchEngineId,
  { label: string; template: string }
> = {
  duckduckgo: {
    label: "DuckDuckGo",
    template: "https://duckduckgo.com/?q=",
  },
  google: {
    label: "Google",
    template: "https://www.google.com/search?q=",
  },
  brave: {
    label: "Brave Search",
    template: "https://search.brave.com/search?q=",
  },
  bing: {
    label: "Bing",
    template: "https://www.bing.com/search?q=",
  },
};

export const QUICK_LINKS: QuickLink[] = [
  { name: "DuckDuckGo", url: "https://duckduckgo.com", tag: "Search" },
  { name: "Google", url: "https://www.google.com", tag: "Search" },
  { name: "YouTube", url: "https://www.youtube.com", tag: "Media" },
  { name: "Wikipedia", url: "https://en.wikipedia.org", tag: "Reference" },
  { name: "GitHub", url: "https://github.com", tag: "Code" },
  { name: "Reddit", url: "https://www.reddit.com", tag: "Social" },
  { name: "Discord", url: "https://discord.com/app", tag: "Chat" },
  { name: "Chess.com", url: "https://www.chess.com", tag: "Games" },
];

export const DEFAULT_WISP_URL =
  process.env.NEXT_PUBLIC_WISP_URL || "ws://localhost:4000/";

export const DEFAULT_PROXY_SETTINGS: ProxySettings = {
  engine: "scramjet",
  searchEngine: "duckduckgo",
  wispUrl: DEFAULT_WISP_URL,
};

export const PROXY_SETTINGS_STORAGE_KEY = "edcube_proxy_settings_v1";

/**
 * Converts a user omnibox input into a valid target URL or search query URL.
 */
export function resolveInputUrl(
  rawInput: string,
  searchEngine: SearchEngineId
): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  // Domain-like pattern (no spaces, contains a dot or localhost)
  const looksLikeHost =
    !/\s/.test(trimmed) &&
    (/^localhost(:\d+)?(\/.*)?$/i.test(trimmed) ||
      /^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?(\/.*)?$/i.test(trimmed));

  if (looksLikeHost) {
    return `https://${trimmed}`;
  }

  const template = SEARCH_ENGINES[searchEngine].template;
  return `${template}${encodeURIComponent(trimmed)}`;
}

/**
 * Normalizes a Wisp URL so it ends with a trailing slash and uses ws:// or wss://.
 */
export function normalizeWispUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return DEFAULT_WISP_URL;
  return trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}

/**
 * Extracts a clean display hostname or fallback title from a URL.
 */
export function getDisplayTitle(url: string | null): string {
  if (!url) return "New Tab";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Decodes a proxied iframe pathname (/~/sj/... or /~/uv/...) back to the real URL.
 */
export function decodeProxyLocation(
  pathname: string,
  uvDecode?: (encoded: string) => string
): string | null {
  if (pathname.startsWith("/~/sj/")) {
    // Scramjet v2 paths look like /~/sj/<controllerId>/<frameId>/<encodedUrl>
    const withoutPrefix = pathname.slice("/~/sj/".length);
    const strippedIds = withoutPrefix.replace(/^[^/]+\/[^/]+\//, "");
    try {
      return decodeURIComponent(strippedIds);
    } catch {
      return strippedIds;
    }
  }
  if (pathname.startsWith("/~/uv/") && uvDecode) {
    const rest = pathname.slice("/~/uv/".length);
    try {
      return uvDecode(rest);
    } catch {
      return rest;
    }
  }
  return null;
}
