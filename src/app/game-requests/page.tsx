import type { Metadata } from "next";
import { SubmissionForm } from "@/components/forms/SubmissionForm";

export const metadata: Metadata = {
  title: "Game Requests",
  description: "Request new free online games to be added to EdCube.",
  alternates: { canonical: "/game-requests" },
};

export default function GameRequestPage() {
  return (
    <SubmissionForm
      table="game_requests"
      heading="Game Request"
      description="Want to see a specific game on EdCube? Submit your request below."
      titleLabel="Game Title"
      titlePlaceholder="e.g. Geometry Dash"
      detailsLabel="Game Details"
      detailsPlaceholder="Tell us about the game or why you'd like it added..."
      additionalPlaceholder="Links, version, or any extra notes (optional)..."
      submitLabel="Submit Game Request"
      successMessage="Your game request has been submitted. Thank you!"
    />
  );
}
