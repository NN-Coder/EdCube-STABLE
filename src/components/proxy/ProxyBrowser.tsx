"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  RotateCw,
  Search,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { openBlank } from "@/lib/cloak";
import {
  DEFAULT_PROXY_SETTINGS,
  PROXY_SETTINGS_STORAGE_KEY,
  ProxyEngine,
  ProxySettings,
  ProxyTab,
  QUICK_LINKS,
  decodeProxyLocation,
  getDisplayTitle,
  normalizeWispUrl,
  resolveInputUrl,
} from "@/lib/proxy/config";
import { ProxySettingsModal } from "./ProxySettingsModal";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    $scramjetController?: any;
    __uv$config?: {
      prefix: string;
      encodeUrl: (url: string) => string;
      decodeUrl: (url: string) => string;
    };
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if ((existing as HTMLScriptElement).dataset.loaded === "true") {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => reject(new Error(`Failed to load ${src}`)),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      "error",
      () => reject(new Error(`Failed to load ${src}`)),
      { once: true }
    );
    document.head.appendChild(script);
  });
}

function createInitialTab(engine: ProxyEngine, id?: string): ProxyTab {
  return {
    id: id ?? `tab-${Math.random().toString(36).slice(2, 9)}`,
    title: "New Tab",
    url: null,
    engine,
    loading: false,
  };
}

export function ProxyBrowser() {
  const [settings, setSettings] = useState<ProxySettings>(
    DEFAULT_PROXY_SETTINGS
  );
  const [hydrated, setHydrated] = useState(false);

  const [tabs, setTabs] = useState<ProxyTab[]>(() => [
    createInitialTab(DEFAULT_PROXY_SETTINGS.engine, "tab-initial"),
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-initial");
  const [omnibox, setOmnibox] = useState("");
  const [status, setStatus] = useState<"initializing" | "ready" | "error">(
    "initializing"
  );
  const [statusError, setStatusError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const iframeRefs = useRef<Record<string, HTMLIFrameElement | null>>({});
  const pendingNavRef = useRef<Record<string, { url: string; engine: ProxyEngine }>>({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scramjetControllerRef = useRef<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scramjetFramesRef = useRef<Record<string, any>>({});

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];

  const executeIframeNavigation = useCallback(
    (tabId: string, targetUrl: string, engine: ProxyEngine) => {
      const iframe = iframeRefs.current[tabId];
      if (!iframe) return false;

      if (engine === "scramjet" && scramjetControllerRef.current) {
        let frame = scramjetFramesRef.current[tabId];
        if (!frame) {
          frame = scramjetControllerRef.current.createFrame(iframe);
          scramjetFramesRef.current[tabId] = frame;
        }
        frame.go(targetUrl);
        return true;
      }

      if (window.__uv$config) {
        iframe.src =
          window.__uv$config.prefix + window.__uv$config.encodeUrl(targetUrl);
        return true;
      }

      return false;
    },
    []
  );

  const initProxyRuntime = useCallback(async (wispUrlInput: string) => {
    setStatus("initializing");
    setStatusError(null);
    const wispUrl = normalizeWispUrl(wispUrlInput);

    try {
      if (!("serviceWorker" in navigator)) {
        throw new Error("Service Workers are not supported in this browser.");
      }

      // 1. Load Scramjet + Controller + Ultraviolet client bundles
      await loadScriptOnce("/scramjet/scramjet.js");
      await loadScriptOnce("/controller/controller.api.js");
      await loadScriptOnce("/uv/uv.bundle.js");
      await loadScriptOnce("/uv/uv.config.js");

      // 2. Register unified Service Worker
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });

      const readyReg = await navigator.serviceWorker.ready;
      const activeSw =
        readyReg.active || registration.active || registration.installing;
      if (!activeSw) {
        throw new Error("Service Worker failed to activate.");
      }

      // 3. Bypass Turbopack/Webpack bundling for /public ES modules
      const nativeImport = new Function("u", "return import(u)") as (
        u: string
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ) => Promise<any>;

      const bareMuxUrl = "/baremux/index.mjs";
      const libcurlUrl = "/libcurl/index.mjs";
      const [{ BareMuxConnection }, libcurlModule] = await Promise.all([
        nativeImport(bareMuxUrl),
        nativeImport(libcurlUrl),
      ]);

      // 4. Initialize LibcurlClient once (avoids Hyper HTTP/2 PROTOCOL_ERROR on Google/YouTube)
      const LibcurlClient = libcurlModule.default;
      const transport = new LibcurlClient({
        wisp: wispUrl,
      });
      if (typeof transport.init === "function") {
        await transport.init();
      }

      // 5. Configure Bare-Mux for Ultraviolet using an adapter that converts
      // between bare-mux's BareHeaders object and libcurl-transport's RawHeaders tuples
      const toRawHeaders = (
        headers:
          | Record<string, string | string[]>
          | [string, string][]
          | undefined
      ): [string, string][] => {
        if (!headers) return [];
        const rawEntries: [string, string][] = [];
        if (Array.isArray(headers)) {
          for (const [k, v] of headers) rawEntries.push([k, v]);
        } else {
          for (const [k, v] of Object.entries(headers)) {
            if (Array.isArray(v)) {
              for (const item of v) rawEntries.push([k, item]);
            } else if (v != null) {
              rawEntries.push([k, v]);
            }
          }
        }
        return rawEntries.filter(([k]) => {
          const lower = k.toLowerCase();
          return (
            lower !== "connection" &&
            lower !== "keep-alive" &&
            lower !== "proxy-connection" &&
            lower !== "transfer-encoding" &&
            lower !== "upgrade"
          );
        });
      };

      const toBareHeaders = (
        headers:
          | [string, string][]
          | Record<string, string | string[]>
          | undefined
      ): Record<string, string | string[]> => {
        if (!headers) return {};
        if (!Array.isArray(headers)) return headers;
        const out: Record<string, string | string[]> = {};
        for (const [k, v] of headers) {
          const key = k.toLowerCase();
          const existing = out[key];
          if (existing === undefined) {
            out[key] = v;
          } else if (Array.isArray(existing)) {
            existing.push(v);
          } else {
            out[key] = [existing, v];
          }
        }
        return out;
      };

      const bareMuxAdapter = {
        get ready() {
          return transport.ready;
        },
        init: () => transport.init(),
        meta: () => transport.meta(),
        request: async (
          remote: URL,
          method: string,
          body: BodyInit | null,
          headers: Record<string, string | string[]> | [string, string][],
          signal: AbortSignal | undefined
        ) => {
          const res = await transport.request(
            remote,
            method,
            body,
            toRawHeaders(headers),
            signal
          );
          return {
            ...res,
            headers: toBareHeaders(res.headers),
          };
        },
        connect: (
          url: URL,
          protocols: string[],
          requestHeaders:
            | Record<string, string | string[]>
            | [string, string][],
          onopen: (protocol: string, extensions: string) => void,
          onmessage: (data: Blob | ArrayBuffer | string) => void,
          onclose: (code: number, reason: string) => void,
          onerror: (error: string) => void
        ) =>
          transport.connect(
            url,
            protocols,
            toRawHeaders(requestHeaders),
            onopen,
            onmessage,
            onclose,
            onerror
          ),
      };

      const bareMux = new BareMuxConnection("/baremux/worker.js");
      await bareMux.setRemoteTransport(bareMuxAdapter, "libcurl-adapter");

      // 6. Configure Scramjet Controller with EpoxyTransport
      const ControllerCtor = window.$scramjetController?.Controller;
      if (!ControllerCtor) {
        throw new Error("Scramjet Controller failed to load.");
      }

      const controller = new ControllerCtor({
        serviceworker: activeSw,
        transport,
      });
      await controller.wait();
      scramjetControllerRef.current = controller;
      scramjetFramesRef.current = {};

      setStatus("ready");
    } catch (err) {
      console.error("[EdCube Proxy] Initialization failed:", err);
      setStatus("error");
      setStatusError(
        err instanceof Error ? err.message : "Failed to initialize proxy."
      );
    }
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PROXY_SETTINGS_STORAGE_KEY);
      if (raw) {
        const parsed = { ...DEFAULT_PROXY_SETTINGS, ...JSON.parse(raw) };
        setSettings(parsed);
        setTabs((prev) =>
          prev.map((t) =>
            t.url === null ? { ...t, engine: parsed.engine } : t
          )
        );
      }
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    initProxyRuntime(settings.wispUrl);
  }, [hydrated, initProxyRuntime, settings.wispUrl]);

  // Sync omnibox when switching tabs
  useEffect(() => {
    setOmnibox(activeTab?.url ?? "");
  }, [activeTab?.id, activeTab?.url]);

  // Flush any pending navigation once the tab's iframe has mounted
  useEffect(() => {
    for (const [tabId, pending] of Object.entries(pendingNavRef.current)) {
      if (executeIframeNavigation(tabId, pending.url, pending.engine)) {
        delete pendingNavRef.current[tabId];
      }
    }
  }, [tabs, status, executeIframeNavigation]);

  const navigateTab = useCallback(
    (tabId: string, rawInput: string, overrideEngine?: ProxyEngine) => {
      const targetUrl = resolveInputUrl(rawInput, settings.searchEngine);
      if (!targetUrl) return;

      const engine = overrideEngine ?? settings.engine;
      pendingNavRef.current[tabId] = { url: targetUrl, engine };

      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                url: targetUrl,
                engine,
                title: getDisplayTitle(targetUrl),
                loading: true,
              }
            : t
        )
      );
      setOmnibox(targetUrl);
    },
    [settings.engine, settings.searchEngine]
  );

  const handleOmniboxSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTab) return;
    navigateTab(activeTab.id, omnibox);
  };

  const handleNewTab = () => {
    const tab = createInitialTab(settings.engine);
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
    setOmnibox("");
  };

  const handleCloseTab = (tabId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    delete scramjetFramesRef.current[tabId];
    delete iframeRefs.current[tabId];

    setTabs((prev) => {
      if (prev.length === 1) {
        const fresh = createInitialTab(settings.engine);
        setActiveTabId(fresh.id);
        return [fresh];
      }
      const idx = prev.findIndex((t) => t.id === tabId);
      const next = prev.filter((t) => t.id !== tabId);
      if (tabId === activeTabId) {
        const fallback = next[Math.max(0, idx - 1)] ?? next[0];
        setActiveTabId(fallback.id);
      }
      return next;
    });
  };

  const handleGoHome = () => {
    if (!activeTab) return;
    delete scramjetFramesRef.current[activeTab.id];
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, url: null, title: "New Tab", loading: false }
          : t
      )
    );
    setOmnibox("");
  };

  const handleBack = () => {
    if (!activeTab) return;
    const frame = scramjetFramesRef.current[activeTab.id];
    if (activeTab.engine === "scramjet" && frame) {
      frame.back();
      return;
    }
    try {
      iframeRefs.current[activeTab.id]?.contentWindow?.history.back();
    } catch {
      // Ignore cross-origin history error
    }
  };

  const handleForward = () => {
    if (!activeTab) return;
    const frame = scramjetFramesRef.current[activeTab.id];
    if (activeTab.engine === "scramjet" && frame) {
      frame.forward();
      return;
    }
    try {
      iframeRefs.current[activeTab.id]?.contentWindow?.history.forward();
    } catch {
      // Ignore cross-origin history error
    }
  };

  const handleReload = () => {
    if (!activeTab || !activeTab.url) return;
    const frame = scramjetFramesRef.current[activeTab.id];
    if (activeTab.engine === "scramjet" && frame) {
      frame.reload();
      return;
    }
    try {
      iframeRefs.current[activeTab.id]?.contentWindow?.location.reload();
    } catch {
      navigateTab(activeTab.id, activeTab.url, activeTab.engine);
    }
  };

  const handleIframeLoad = (tabId: string) => {
    const iframe = iframeRefs.current[tabId];
    let resolvedUrl: string | null = null;
    let pageTitle: string | null = null;

    try {
      const win = iframe?.contentWindow;
      if (win) {
        resolvedUrl = decodeProxyLocation(
          win.location.pathname,
          window.__uv$config?.decodeUrl
        );
        if (win.document?.title) {
          pageTitle = win.document.title;
        }
      }
    } catch {
      // Ignore if frame is still transitioning
    }

    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== tabId) return t;
        const nextUrl = resolvedUrl || t.url;
        return {
          ...t,
          url: nextUrl,
          title: pageTitle || getDisplayTitle(nextUrl),
          loading: false,
        };
      })
    );

    if (tabId === activeTabId && resolvedUrl) {
      setOmnibox(resolvedUrl);
    }
  };

  const handleSaveSettings = (next: ProxySettings) => {
    const normalized: ProxySettings = {
      ...next,
      wispUrl: normalizeWispUrl(next.wispUrl),
    };
    setSettings(normalized);
    try {
      window.localStorage.setItem(
        PROXY_SETTINGS_STORAGE_KEY,
        JSON.stringify(normalized)
      );
    } catch {
      // Ignore storage errors
    }
  };

  const toggleFullscreen = async () => {
    if (!shellRef.current) return;
    if (!document.fullscreenElement) {
      await shellRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  return (
    <div className="w-[94%] max-w-[1440px] mx-auto py-4">
      <div
        ref={shellRef}
        className="flex flex-col h-[calc(100vh-140px)] min-h-[560px] rounded-2xl border border-border bg-[#0b0716]/90 backdrop-blur-xl shadow-2xl overflow-hidden"
      >
        {/* Tab Bar */}
        <div className="flex items-center gap-1.5 px-3 pt-2.5 pb-1.5 border-b border-border/60 bg-black/40 overflow-x-auto">
          {tabs.map((tab) => {
            const isActive = tab.id === activeTab?.id;
            return (
              <div
                key={tab.id}
                role="button"
                tabIndex={0}
                onClick={() => setActiveTabId(tab.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    setActiveTabId(tab.id);
                  }
                }}
                className={`group flex items-center gap-2 min-w-[130px] max-w-[210px] px-3 py-1.5 rounded-t-xl border text-xs cursor-pointer transition-all ${
                  isActive
                    ? "bg-[#161028] border-border text-foreground shadow-[0_-2px_12px_rgba(0,255,204,0.1)]"
                    : "bg-transparent border-transparent text-muted-foreground hover:bg-white/5 hover:text-foreground"
                }`}
              >
                <Globe
                  className={`w-3.5 h-3.5 shrink-0 ${
                    tab.loading
                      ? "animate-spin text-accent"
                      : isActive
                        ? "text-accent"
                        : "text-muted-foreground"
                  }`}
                />
                <span className="truncate flex-1 font-medium">{tab.title}</span>
                <button
                  type="button"
                  onClick={(e) => handleCloseTab(tab.id, e)}
                  className="opacity-60 group-hover:opacity-100 rounded p-0.5 hover:bg-white/10 transition-opacity"
                  aria-label={`Close ${tab.title}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={handleNewTab}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-accent transition-colors shrink-0"
            title="New Tab"
            aria-label="New Tab"
          >
            <Plus className="w-4 h-4" />
          </button>

          <div className="ml-auto flex items-center gap-2 pl-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                status === "ready"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : status === "initializing"
                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                    : "bg-red-500/15 text-red-300 border border-red-500/30"
              }`}
              title={statusError || `Engine: ${settings.engine}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  status === "ready"
                    ? "bg-emerald-400"
                    : status === "initializing"
                      ? "bg-amber-400 animate-pulse"
                      : "bg-red-400"
                }`}
              />
              {settings.engine === "scramjet" ? "Scramjet" : "Ultraviolet"}
            </span>
          </div>
        </div>

        {/* Navigation Toolbar */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-border/60 bg-[#120c22]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleBack}
              disabled={!activeTab?.url}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground disabled:opacity-30 transition-colors"
              title="Back"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleForward}
              disabled={!activeTab?.url}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground disabled:opacity-30 transition-colors"
              title="Forward"
              aria-label="Forward"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleReload}
              disabled={!activeTab?.url}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground disabled:opacity-30 transition-colors"
              title="Reload"
              aria-label="Reload"
            >
              <RotateCw
                className={`w-4 h-4 ${activeTab?.loading ? "animate-spin text-accent" : ""}`}
              />
            </button>
            <button
              type="button"
              onClick={handleGoHome}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors"
              title="Proxy Home"
              aria-label="Proxy Home"
            >
              <Home className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleOmniboxSubmit} className="flex-1 flex">
            <div className="flex items-center gap-2 w-full rounded-xl border border-border bg-black/50 px-3 py-1.5 focus-within:border-accent transition-colors">
              <Lock className="w-3.5 h-3.5 text-accent shrink-0" />
              <input
                type="text"
                value={omnibox}
                onChange={(e) => setOmnibox(e.target.value)}
                placeholder="Search the web or enter a URL (e.g. wikipedia.org)..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={openBlank}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-accent transition-colors"
              title="Open in about:blank Cloak"
              aria-label="Open in about:blank Cloak"
            >
              <ExternalLink className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (document.fullscreenElement) {
                  try {
                    await document.exitFullscreen();
                  } catch {
                    // Ignore fullscreen exit errors
                  }
                }
                setSettingsOpen(true);
              }}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-accent transition-colors"
              title="Proxy Settings"
              aria-label="Proxy Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div className="relative flex-1 bg-[#080511] overflow-hidden">
          {activeTab?.url === null && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 overflow-y-auto">
              <div className="w-full max-w-2xl text-center space-y-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-heading uppercase tracking-wider text-accent">
                    <Sparkles className="w-3.5 h-3.5" />
                    EdCube Private Browser
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-heading font-bold uppercase tracking-wider text-primary neon-glow">
                    EdCube Proxy
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Browse freely through{" "}
                    <span className="text-foreground font-medium">
                      {settings.engine === "scramjet"
                        ? "Scramjet"
                        : "Ultraviolet"}
                    </span>{" "}
                    with encrypted Wisp transport.
                  </p>
                </div>

                <form
                  onSubmit={handleOmniboxSubmit}
                  className="flex items-center gap-2 rounded-2xl border border-border bg-black/60 p-2 shadow-[0_0_25px_rgba(0,255,204,0.08)] focus-within:border-accent transition-colors"
                >
                  <Search className="w-5 h-5 text-muted-foreground ml-2 shrink-0" />
                  <input
                    type="text"
                    value={omnibox}
                    onChange={(e) => setOmnibox(e.target.value)}
                    placeholder="Enter URL or search query..."
                    className="flex-1 bg-transparent py-2 text-sm sm:text-base text-foreground placeholder:text-muted-foreground focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    disabled={status !== "ready"}
                    className="rounded-xl bg-accent px-5 py-2.5 text-xs font-heading font-bold uppercase tracking-wider text-black hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    Go
                  </button>
                </form>

                {status === "error" && statusError && (
                  <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300 text-left">
                    <strong>Proxy initialization error:</strong> {statusError}
                  </div>
                )}

                <div className="pt-2">
                  <div className="text-xs font-heading uppercase tracking-wider text-muted-foreground mb-3">
                    Quick Launch
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {QUICK_LINKS.map((link) => (
                      <button
                        key={link.name}
                        type="button"
                        disabled={status !== "ready"}
                        onClick={() => navigateTab(activeTab.id, link.url)}
                        className="group flex flex-col items-start rounded-xl border border-border bg-white/5 p-3 text-left hover:border-accent/60 hover:bg-accent/10 disabled:opacity-40 transition-all"
                      >
                        <span className="text-sm font-medium text-foreground group-hover:text-accent transition-colors">
                          {link.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground mt-0.5">
                          {link.tag}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tabs
            .filter((t) => t.url !== null)
            .map((tab) => (
              <iframe
                key={tab.id}
                ref={(el) => {
                  iframeRefs.current[tab.id] = el;
                }}
                title={tab.title}
                onLoad={() => handleIframeLoad(tab.id)}
                className={
                  tab.id === activeTab?.id
                    ? "w-full h-full border-0 bg-white"
                    : "hidden"
                }
              />
            ))}
        </div>
      </div>

      <ProxySettingsModal
        key={settingsOpen ? "open" : "closed"}
        open={settingsOpen}
        settings={settings}
        status={status}
        statusError={statusError}
        onClose={() => setSettingsOpen(false)}
        onSave={handleSaveSettings}
        onReinit={() => initProxyRuntime(settings.wispUrl)}
      />
    </div>
  );
}
