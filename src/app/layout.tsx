import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowDesk - Automate Your Meetings",
  description: "FlowDesk auto-joins meetings, writes reports, creates tickets, and generates status updates.",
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
