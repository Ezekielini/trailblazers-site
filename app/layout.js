import './globals.css';
import Effects from '../components/Effects';

export const metadata = {
  title: 'The Trailblazers — Learn. Grow. Become.',
  description: 'The Trailblazers is a founder-led mentorship and continuous learning community shaped by the books, teachings and guidance of Oluwaferanmi Famawode.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@600;700;800&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="/css/styles.css" />
        <link rel="stylesheet" href="/css/animations.css" />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Effects />
      </body>
    </html>
  );
}
