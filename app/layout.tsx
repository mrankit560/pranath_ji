import type { Metadata } from "next";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/context";
import { AudioProvider } from "@/lib/audio/AudioContext";
import { LanguageWelcomeModal } from "@/components/header/LanguageWelcomeModal";
import { PersistentAudioPlayer } from "@/components/audio/PersistentAudioPlayer";
import { StoreHydrator } from "@/components/common/StoreHydrator";
import { SSR_STATE_ID, serializeSsrState, getLiveDatabaseSnapshot } from "@/lib/data/store";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  metadataBase: new URL("https://sadhaulidham.com"),
  title: {
    default: "साढौली धाम | श्री प्राणनाथ जी वाणी — Sadhauli Dham",
    template: "%s | Sadhauli Dham",
  },
  description:
    "श्री निजानंद आश्रम साढौली धाम, हरिद्वार (उत्तराखण्ड) — The official spiritual sanctuary of Mahamati Shri Prannath Ji, Tartam Vani, Satsang, and Digital Library (sadhaulidham.com).",
  keywords: [
    "Sadhauli Dham",
    "साढौली धाम",
    "sadhaulidham.com",
    "Sadhauli Dham Haridwar",
    "Shri Prannath Ji",
    "श्री प्राणनाथ जी",
    "Paramdham",
    "परमधाम",
    "Tartam Vani",
    "तारतम वाणी",
    "Nijanand Sampradaya",
    "निजानंद सम्प्रदाय",
    "Brahm Gyan",
    "ब्रह्मज्ञान",
    "Spiritual Library",
  ],
  authors: [{ name: "Sadhauli Dham Research & Media Council" }],
  openGraph: {
    type: "website",
    locale: "hi_IN",
    url: "https://sadhaulidham.com",
    title: "साढौली धाम | श्री प्राणनाथ जी वाणी — Sadhauli Dham",
    description:
      "श्री निजानंद आश्रम साढौली धाम, हरिद्वार — The official spiritual sanctuary of Divine Wisdom, Tartam Vani & Nijanand Sampradaya.",
    images: [
      {
        url: "https://sadhaulidham.com/assets/sadhauli-banner.jpg",
        width: 1200,
        height: 630,
        alt: "Sadhauli Dham Haridwar",
      },
    ],
    siteName: "साढौली धाम | Shri Prannath Ji Vani (sadhaulidham.com)",
  },
  twitter: {
    card: "summary_large_image",
    title: "साढौली धाम | श्री प्राणनाथ जी वाणी — Sadhauli Dham",
    description:
      "श्री निजानंद आश्रम साढौली धाम, हरिद्वार — The official spiritual sanctuary of Divine Wisdom, Tartam Vani & Nijanand Sampradaya.",
    images: ["https://sadhaulidham.com/assets/sadhauli-banner.jpg"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const ssrState = await getLiveDatabaseSnapshot();

  return (
    <html lang="hi">
      <body className="bg-surface text-ink antialiased">
        {/* The data this page was server-rendered from. The client store reads it
            before React hydrates so both sides start from identical state. */}
        <script
          id={SSR_STATE_ID}
          type="application/json"
          dangerouslySetInnerHTML={{ __html: serializeSsrState(ssrState) }}
        />
        <StoreHydrator />
        <I18nProvider>
          <AudioProvider>
            <LanguageWelcomeModal />
            {children}
            <PersistentAudioPlayer />
          </AudioProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
