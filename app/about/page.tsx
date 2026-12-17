"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/context";
import { store } from "@/lib/data/store";
import { AboutSectionContent, SiteSettings } from "@/lib/data/types";
import { Navbar } from "@/components/header/Navbar";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { Footer } from "@/components/footer/Footer";
import {
  Sparkles,
  MapPin,
  ExternalLink,
  CheckCircle,
  HelpCircle,
} from "lucide-react";

export default function AboutPage() {
  const { language } = useI18n();
  const isEn = language === "en";
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [content, setContent] = useState<AboutSectionContent>(() =>
    store.getAboutContent()
  );
  const [settings, setSettings] = useState<SiteSettings>(() =>
    store.getSettings()
  );

  useEffect(() => {
    setContent(store.getAboutContent());
    setSettings(store.getSettings());
    const unsub = store.subscribe(() => {
      setContent(store.getAboutContent());
      setSettings(store.getSettings());
    });
    return () => unsub();
  }, []);

  const questions = isEn ? content.questionsEn : content.questionsHi;
  const services = isEn ? content.servicesListEn : content.servicesListHi;

  return (
    <main className="min-h-screen bg-surface text-ink">
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />
      <SearchOverlay
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />

      {/* Header Banner */}
      <section className="pt-32 pb-12 bg-gradient-to-b from-surface-2/90 via-surface-2/50 to-transparent border-b border-line">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/15 border border-gold-400/45 text-gold-700 text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5 text-gold-700" />
            {isEn ? "About Ashram" : "आश्रम परिचय (About)"}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gold-gradient font-spiritual-heading leading-normal py-1 overflow-visible mb-4">
            {isEn ? content.titleEn : content.titleHi}
          </h1>

          <p className="text-sm sm:text-base text-gold-muted/90 max-w-2xl mx-auto">
            {isEn ? content.welcomeEn : content.welcomeHi}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="spiritual-glass-card rounded-3xl p-6 sm:p-12 border border-line space-y-10 shadow-2xl">
          {/* Welcome Intro */}
          <div className="text-center pb-8 border-b border-line">
            <div className="relative w-28 h-28 mx-auto mb-4">
              <Image
                src="/assets/logo-emblem.png"
                alt="Sadhauli Dham Emblem"
                width={112}
                height={112}
                className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(168,128,26,0.25)]"
              />
            </div>
            <p className="text-base sm:text-lg text-ink/90 leading-relaxed font-medium max-w-2xl mx-auto">
              {isEn ? content.subtitleEn : content.subtitleHi}
            </p>
          </div>

          {/* Section: Purpose of Human Life */}
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-gold-gradient font-spiritual-heading leading-normal py-0.5 overflow-visible flex items-center gap-2">
              <span>✦</span>
              <span>
                {isEn ? content.purposeHeadingEn : content.purposeHeadingHi}
              </span>
            </h2>
            <p className="text-sm sm:text-base text-ink/85 leading-relaxed">
              {isEn ? content.purposeBodyEn : content.purposeBodyHi}
            </p>
          </div>

          {/* Section: Questions */}
          <div className="space-y-4 bg-surface-sunk/70 rounded-2xl p-6 border border-line">
            <h3 className="text-lg sm:text-xl font-bold text-gold-700 font-devanagari flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-gold-700 flex-shrink-0" />
              <span>
                {isEn
                  ? content.questionsHeadingEn
                  : content.questionsHeadingHi}
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {questions.map((q, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-surface-2/60 border border-line text-xs sm:text-sm text-gold-800 font-medium"
                >
                  {q}
                </div>
              ))}
            </div>

            <p className="text-xs sm:text-sm text-ink/80 pt-3 border-t border-line leading-relaxed">
              {isEn ? content.tartamAnswerEn : content.tartamAnswerHi}
            </p>
          </div>

          {/* Section: Services */}
          <div className="space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-gold-gradient font-spiritual-heading leading-normal py-0.5 overflow-visible flex items-center gap-2">
              <span>✦</span>
              <span>
                {isEn ? content.servicesHeadingEn : content.servicesHeadingHi}
              </span>
            </h2>
            <p className="text-sm text-ink/80">
              {isEn
                ? "In this sacred Paramdham, available in one sacred destination—"
                : "इस पावन परमधाम में आपको एक ही स्थान पर उपलब्ध हैं—"}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {services.map((s, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-xl bg-surface-2/50 border border-line text-xs sm:text-sm text-ink/90"
                >
                  <CheckCircle className="w-4 h-4 text-emerald-700 flex-shrink-0" />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Message */}
          <div className="text-center p-8 rounded-2xl bg-gradient-to-b from-gold-500/15 via-gold-500/5 to-transparent border border-gold-400/40">
            <h3 className="text-xs uppercase tracking-widest text-gold-700 font-bold mb-3">
              {isEn ? content.messageHeadingEn : content.messageHeadingHi}
            </h3>
            <blockquote className="text-xl sm:text-2xl font-spiritual-heading text-gold-gradient font-semibold leading-relaxed py-1 overflow-visible mb-4">
              {isEn ? content.messageQuoteEn : content.messageQuoteHi}
            </blockquote>
            <p className="text-xs sm:text-sm text-ink/80 max-w-lg mx-auto leading-relaxed">
              {isEn ? content.messageCtaEn : content.messageCtaHi}
            </p>
          </div>

          {/* Location & Navigation Actions */}
          <div className="pt-6 border-t border-line flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-ink/70">
              <MapPin className="w-4 h-4 text-gold-700" />
              <span>{isEn ? settings.addressEn : settings.addressHi}</span>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/contact"
                className="px-4 py-2 rounded-full bg-gold-gradient text-on-gold text-xs font-bold shadow-gold-sm hover:scale-105 transition-transform"
              >
                {isEn ? "Contact Page" : "संपर्क पृष्ठ"}
              </Link>
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5"
              >
                <span>Google Maps</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
