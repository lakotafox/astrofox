import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { GridBackground } from "@/components/GridBackground";
import { DownloadQueueProvider } from "@/components/DownloadQueueContext";
import { DownloadQueueUI } from "@/components/DownloadQueueUI";

export const metadata: Metadata = {
  title: "Astro Fox Archive",
  description: "Preserving the classics from the golden age of gaming",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <DownloadQueueProvider>
          <GridBackground />
          <Navbar />
          {children}
          <DownloadQueueUI />
        </DownloadQueueProvider>
      </body>
    </html>
  );
}
