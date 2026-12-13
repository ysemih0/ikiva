import "./globals.css";
export const metadata = {
  title: "İkiva • Kişilik testi ve ilişki uyumu",
  description:
    "Ücretsiz Big Five kişilik testi ile kendini tanı. Değerlerini, beklentilerini ve karşılıklı uyumunu keşfet.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "İkiva • Kendini tanı, uyumunu keşfet",
    description: "Fotoğrafsız tanışma ve ücretsiz ilişki profili.",
    locale: "tr_TR",
    type: "website",
  },
};
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
