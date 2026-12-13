"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/header/Navbar";
import { HeroSection } from "@/components/hero/HeroSection";
import { DailyQuoteCard } from "@/components/common/DailyQuoteCard";
import { HolyDhamsSection } from "@/components/home/HolyDhamsSection";
import { SpiritualCentersSection } from "@/components/home/SpiritualCentersSection";
import { SatguruSection } from "@/components/home/SatguruSection";
import { SectionDivider } from "@/components/common/SectionDivider";
import { SearchOverlay } from "@/components/search/SearchOverlay";
import { Footer } from "@/components/footer/Footer";

export default function HomePage() {
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  return (
    <main className="min-h-screen bg-surface text-ink">
      {/* Sticky Header */}
      <Navbar onOpenSearch={() => setIsSearchOpen(true)} />

      {/* Global Search Modal */}
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* 1. Cinematic Hero Section (with 4 Action Cards, 3D Mandala, and Upcoming Event Banner) */}
      <HeroSection />

      {/* 2. Today's Spiritual Thought */}
      <section className="py-4">
        <DailyQuoteCard />
      </section>

      {/* 3. Satguru Maharaj Ji */}
      <SatguruSection />

      <SectionDivider symbol="🪷" />

      {/* 4. Our Spiritual Wisdom & Seva Centers (3 Centers established by Maharaj Ji) */}
      <SpiritualCentersSection />

      <SectionDivider symbol="🏛️" />

      {/* 5. Sacred Supreme Dhams of Nijanand Sampradaya (Panna, Jamnagar, Surat) */}
      <HolyDhamsSection />

      {/* Footer */}
      <Footer />
    </main>
  );
}
