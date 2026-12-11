import './globals.css';

export const metadata = {
  title: 'Lari Cahyo',
  description: 'Plan lari 12 minggu, data Strava dan COROS, dan alarm latihan.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icons/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/icons/apple-touch-icon.png' }]
  },
  appleWebApp: { capable: true, title: 'Lari', statusBarStyle: 'black-translucent' },
  other: { 'mobile-web-app-capable': 'yes' }
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0F1412',
  colorScheme: 'dark'
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
