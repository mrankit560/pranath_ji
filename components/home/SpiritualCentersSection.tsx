"use client";

import React, { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n/context";
import { store } from "@/lib/data/store";
import { HolyDham } from "@/lib/data/types";
import { Building2 } from "lucide-react";
import {
  SacredCarouselSection,
  SacredCarouselItem,
} from "@/components/home/SacredCarouselSection";

export const SpiritualCentersSection: React.FC = () => {
  const { language } = useI18n();
  const isEn = language === "en";
  const [centers, setCenters] = useState<HolyDham[]>(() =>
    store.getSpiritualCenters()
  );

  useEffect(() => {
    setCenters(store.getSpiritualCenters());
    const unsub = store.subscribe(() => {
      setCenters(store.getSpiritualCenters());
    });
    return () => unsub();
  }, []);

  const items: SacredCarouselItem[] = centers.map((center, idx) => ({
    id: center.id,
    title: isEn ? center.nameEn || center.nameHi : center.nameHi,
    location: isEn
      ? center.locationEn || center.location
      : center.locationHi || center.location,
    tag: isEn
      ? center.tagEn || "Holy Ashram"
      : center.tagHi || "पावन आश्रम",
    counterText: isEn
      ? `Center ${idx + 1} of ${centers.length}`
      : `केंद्र ${idx + 1} / ${centers.length}`,
    description: isEn
      ? center.descriptionEn || center.descriptionHi
      : center.descriptionHi,
    image: center.imageUrl || center.images?.[0] || "/assets/sadhauli-mandir.jpg",
    mapUrl: center.mapUrl,
    mapLabel: isEn ? "View on Google Maps" : "गूगल मैप्स",
  }));

  return (
    <SacredCarouselSection
      id="spiritual-centers"
      badgeIcon={<Building2 className="w-3.5 h-3.5 text-[#B87A1E]" />}
      badgeText={isEn ? "Spiritual & Seva Centers" : "आध्यात्मिक सेवा केंद्र"}
      heading={
        isEn
          ? "Our Spiritual Wisdom & Seva Centers"
          : "हमारे आध्यात्मिक ज्ञान एवं सेवा केंद्र"
      }
      subtitle={
        isEn
          ? "Dedicated spiritual sanctums established under the divine guidance of Revered Satguru Shri Netrapal Ji Maharaj Ji."
          : "परम वंदनीय सद्गुरु श्री नेत्रपाल जी महाराज जी के पावन मार्गदर्शन में स्थापित आध्यात्मिक सेवा केंद्र।"
      }
      items={items}
      sectionBackgroundClass="bg-gradient-to-b from-[#F9F7F2] via-[#FDFAF6] to-[#F9F7F2]"
      edgeFadeHex="#F9F7F2"
      detailsLabel={isEn ? "Details" : "विवरण"}
      getDotLabel={(idx) => `Go to center ${idx + 1}`}
    />
  );
};
