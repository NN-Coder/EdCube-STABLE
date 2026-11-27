import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings",
  description: "Customize your EdCube preferences and settings.",
  robots: { index: false, follow: false },
};

export default function SettingsPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-[5%] text-center">
      <h1 className="text-4xl font-heading font-bold text-primary neon-glow mb-4 uppercase tracking-wider">
        Settings
      </h1>
      <p className="text-muted-foreground text-base max-w-lg">
        Coming soon.
      </p>
    </div>
  );
}
