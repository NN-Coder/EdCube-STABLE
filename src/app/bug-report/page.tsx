import type { Metadata } from "next";
import { SubmissionForm } from "@/components/forms/SubmissionForm";

export const metadata: Metadata = {
  title: "Bug Report",
  description: "Report bugs or technical issues on EdCube.",
  alternates: { canonical: "/bug-report" },
};

export default function BugReportPage() {
  return (
    <SubmissionForm
      table="bug_reports"
      heading="Bug Report"
      description="Found a broken game or technical issue on EdCube? Let us know below."
      titleLabel="Title"
      titlePlaceholder="e.g. Slope fails to load"
      detailsLabel="Bug Details"
      detailsPlaceholder="Describe what happened and how to reproduce the issue..."
      additionalPlaceholder="Browser, device, or any extra details (optional)..."
      submitLabel="Submit Bug Report"
      successMessage="Your bug report has been submitted. Thank you!"
      prefillQueryParam="game"
    />
  );
}
