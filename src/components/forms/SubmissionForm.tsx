"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { Send, CheckCircle, AlertCircle } from "lucide-react";

interface SubmissionFormProps {
  table: "bug_reports" | "game_requests";
  heading: string;
  description: string;
  titleLabel: string;
  titlePlaceholder: string;
  detailsLabel: string;
  detailsPlaceholder: string;
  additionalLabel?: string;
  additionalPlaceholder?: string;
  submitLabel: string;
  successMessage: string;
  prefillQueryParam?: string;
}

function SubmissionFormInner({
  table,
  heading,
  description,
  titleLabel,
  titlePlaceholder,
  detailsLabel,
  detailsPlaceholder,
  additionalLabel = "Additional Details (Optional)",
  additionalPlaceholder = "Any extra context, links, or notes...",
  submitLabel,
  successMessage,
  prefillQueryParam,
}: SubmissionFormProps) {
  const searchParams = useSearchParams();
  const initialTitle = prefillQueryParam ? (searchParams.get(prefillQueryParam) ?? "") : "";

  const [username, setUsername] = useState("");
  const [title, setTitle] = useState(initialTitle);
  const [details, setDetails] = useState("");
  const [additionalDetails, setAdditionalDetails] = useState("");
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!active || !user) return;
      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) return;
      const resolvedUsername =
        profile?.username ||
        (typeof user.user_metadata?.username === "string" ? user.user_metadata.username : "") ||
        user.email?.split("@")[0] ||
        "";

      if (resolvedUsername) {
        setUsername((prev) => prev || resolvedUsername);
      }
    });

    return () => {
      active = false;
    };
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const trimmedTitle = title.trim();
    const trimmedDetails = details.trim();
    const trimmedAdditional = additionalDetails.trim();

    if (!trimmedUsername || !trimmedTitle || !trimmedDetails) {
      setStatus({ type: "error", message: "Please fill out all required fields." });
      return;
    }

    setLoading(true);
    setStatus(null);

    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase.from(table).insert({
      user_id: user?.id || null,
      username: trimmedUsername,
      title: trimmedTitle,
      details: trimmedDetails,
      additional_details: trimmedAdditional || null,
    });

    if (error) {
      setStatus({ type: "error", message: "Failed to submit. Please try again." });
    } else {
      setStatus({ type: "success", message: successMessage });
      setTitle("");
      setDetails("");
      setAdditionalDetails("");
      if (!user) setUsername("");
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center min-h-[60vh] px-[5%] py-12">
      <div className="w-full max-w-2xl bg-card border border-border rounded-2xl p-8 relative overflow-hidden">
        <h1 className="text-4xl font-heading font-bold text-primary neon-glow mb-2 uppercase tracking-wider text-center">
          {heading}
        </h1>
        <p className="text-muted-foreground text-sm text-center mb-8">
          {description}
        </p>

        {status && (
          <div
            className={`mb-6 p-4 rounded-lg flex items-center gap-3 text-sm ${
              status.type === "success"
                ? "bg-primary/10 border border-primary/30 text-primary"
                : "bg-destructive/10 border border-destructive/30 text-destructive"
            }`}
          >
            {status.type === "success" ? (
              <CheckCircle className="w-5 h-5 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0" />
            )}
            {status.message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <label htmlFor="username" className="text-sm font-medium text-foreground ml-1">
              Username
            </label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-12 rounded-lg border border-input bg-background/50 px-4 text-sm text-foreground transition-all duration-300 focus:outline-none focus:border-primary"
              placeholder="Your username"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="title" className="text-sm font-medium text-foreground ml-1">
              {titleLabel}
            </label>
            <input
              id="title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-12 rounded-lg border border-input bg-background/50 px-4 text-sm text-foreground transition-all duration-300 focus:outline-none focus:border-primary"
              placeholder={titlePlaceholder}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="details" className="text-sm font-medium text-foreground ml-1">
              {detailsLabel}
            </label>
            <textarea
              id="details"
              required
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full min-h-[120px] rounded-lg border border-input bg-background/50 p-4 text-sm text-foreground transition-all duration-300 focus:outline-none focus:border-primary resize-y"
              placeholder={detailsPlaceholder}
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="additionalDetails" className="text-sm font-medium text-foreground ml-1">
              {additionalLabel}
            </label>
            <textarea
              id="additionalDetails"
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              className="w-full min-h-[96px] rounded-lg border border-input bg-background/50 p-4 text-sm text-foreground transition-all duration-300 focus:outline-none focus:border-primary resize-y"
              placeholder={additionalPlaceholder}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-lg text-sm font-bold tracking-widest uppercase bg-primary text-primary-foreground hover:bg-primary/90 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? (
              "Submitting..."
            ) : (
              <>
                <Send className="w-4 h-4" /> {submitLabel}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/** Shared submission form for bug reports and game requests. */
export function SubmissionForm(props: SubmissionFormProps) {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center">Loading...</div>}>
      <SubmissionFormInner {...props} />
    </Suspense>
  );
}
