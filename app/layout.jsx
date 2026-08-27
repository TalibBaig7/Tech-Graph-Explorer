import './globals.css';

export const metadata = {
  title: 'Knowledge Graph Explorer',
  description:
    'Explore how technologies, skills, roles, and concepts connect — built on CognoDB.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/*
          eslint-disable-next-line @next/next/no-page-custom-font --
          this rule only applies to the Pages Router's per-page _document.js
          pattern; app/layout.jsx is the App Router's documented place for a
          root-level font <link>, so the warning is a known false positive here.
        */}
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-paper text-ink antialiased">{children}</body>
    </html>
  );
}
