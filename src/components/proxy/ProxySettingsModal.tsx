"use client";

import { useState } from "react";
import { X, RotateCcw, RefreshCw, Shield, Server, Search } from "lucide-react";
import {
  DEFAULT_WISP_URL,
  ProxyEngine,
  ProxySettings,
  SEARCH_ENGINES,
  SearchEngineId,
} from "@/lib/proxy/config";

interface ProxySettingsModalProps {
  open: boolean;
  settings: ProxySettings;
  status: "initializing" | "ready" | "error";
  statusError: string | null;
  onClose: () => void;
  onSave: (next: ProxySettings) => void;
  onReinit: () => void;
}

export function ProxySettingsModal({
  open,
  settings,
  status,
  statusError,
  onClose,
  onSave,
  onReinit,
}: ProxySettingsModalProps) {
  const [draft, setDraft] = useState<ProxySettings>(settings);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-[#0c0818]/95 p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border/60 pb-4 mb-5">
          <div>
            <h2 className="text-lg font-heading font-bold uppercase tracking-wider text-primary neon-glow">
              Proxy Settings
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure rewriting engine, search provider, and Wisp tunnel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground transition-colors"
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Proxy Engine */}
          <div>
            <label className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-primary mb-2">
              <Shield className="w-3.5 h-3.5" />
              Proxy Engine
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  {
                    id: "scramjet" as ProxyEngine,
                    name: "Scramjet",
                    desc: "Default • WASM rewriter, fastest",
                  },
                  {
                    id: "ultraviolet" as ProxyEngine,
                    name: "Ultraviolet",
                    desc: "Fallback • Classic compatibility",
                  },
                ] as const
              ).map((item) => {
                const active = draft.engine === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, engine: item.id })}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      active
                        ? "border-accent bg-accent/10 text-foreground shadow-[0_0_15px_rgba(0,255,204,0.18)]"
                        : "border-border bg-white/5 text-muted-foreground hover:border-primary/50"
                    }`}
                  >
                    <div className="text-sm font-heading font-semibold text-foreground">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground mt-0.5">
                      {item.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search Engine */}
          <div>
            <label
              htmlFor="proxy-search-engine"
              className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-primary mb-2"
            >
              <Search className="w-3.5 h-3.5" />
              Default Search Engine
            </label>
            <select
              id="proxy-search-engine"
              value={draft.searchEngine}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  searchEngine: e.target.value as SearchEngineId,
                })
              }
              className="w-full rounded-xl border border-border bg-black/50 px-3 py-2.5 text-sm text-foreground focus:border-accent focus:outline-none"
            >
              {Object.entries(SEARCH_ENGINES).map(([id, info]) => (
                <option key={id} value={id}>
                  {info.label}
                </option>
              ))}
            </select>
          </div>

          {/* Wisp Server URL */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="proxy-wisp-url"
                className="flex items-center gap-2 text-xs font-heading uppercase tracking-wider text-primary"
              >
                <Server className="w-3.5 h-3.5" />
                Wisp Server URL
              </label>
              <span
                className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                  status === "ready"
                    ? "bg-emerald-500/20 text-emerald-300"
                    : status === "initializing"
                      ? "bg-amber-500/20 text-amber-300"
                      : "bg-red-500/20 text-red-300"
                }`}
              >
                {status === "ready"
                  ? "Connected"
                  : status === "initializing"
                    ? "Initializing..."
                    : "Error"}
              </span>
            </div>
            <div className="flex gap-2">
              <input
                id="proxy-wisp-url"
                type="text"
                value={draft.wispUrl}
                onChange={(e) =>
                  setDraft({ ...draft, wispUrl: e.target.value })
                }
                placeholder="wss://wisp.yourdomain.com/"
                className="flex-1 rounded-xl border border-border bg-black/50 px-3 py-2.5 text-sm text-foreground font-mono focus:border-accent focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  setDraft({ ...draft, wispUrl: DEFAULT_WISP_URL })
                }
                title="Reset to default Wisp URL"
                className="rounded-xl border border-border bg-white/5 px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
            {statusError && (
              <p className="text-xs text-red-400 mt-1.5">{statusError}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/60">
            <button
              type="button"
              onClick={onReinit}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white/5 px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-white/10 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reload Worker
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl px-4 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-accent px-4 py-2 text-xs font-heading font-bold uppercase tracking-wider text-black hover:opacity-90 transition-opacity"
              >
                Save Changes
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
