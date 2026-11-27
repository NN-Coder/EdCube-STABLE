import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Global Chat",
  description: "Connect with the EdCube gaming community in Global Chat.",
  alternates: { canonical: "/chat" },
};

export default function ChatPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-[5%] text-center">
      <h1 className="text-4xl font-heading font-bold text-primary neon-glow mb-4 uppercase tracking-wider">
        Global Chat
      </h1>
      <p className="text-muted-foreground text-base max-w-lg">
        Coming soon.
      </p>
    </div>
  );
}
