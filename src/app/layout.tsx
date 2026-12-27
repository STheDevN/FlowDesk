import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowDesk — AI Engineering Operations",
  description:
    "Turn meeting transcripts, audio recordings, and engineering notes into approved Jira tickets, Confluence docs, Slack standups, and weekly impact reports.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark antialiased">
      <body className="bg-background text-foreground min-h-screen flex flex-col selection:bg-primary/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
