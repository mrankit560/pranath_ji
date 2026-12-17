"use client";

import React, { useState, useEffect } from "react";
import { useI18n } from "@/lib/i18n/context";
import { store } from "@/lib/data/store";
import { HolyDham } from "@/lib/data/types";
import { Landmark } from "lucide-react";
import {
  SacredCarouselSection,
  SacredCarouselItem,
} from "@/components/home/SacredCarouselSection";

export const HolyDhamsSection: React.FC = () => {
  const { language } = useI18n();
  const isEn = language === "en";
  const [dhams, setDhams] = useState<HolyDham[]>(() => store.getSupremeDhams());

  useEffect(() => {
    setDhams(store.getSupremeDhams());
    const unsub = store.subscribe(() => {
      setDhams(store.getSupremeDhams());
    });
    return () => unsub();
  }, []);

  const items: SacredCarouselItem[] = dhams.map((dham, idx) => ({
    id: dham.id,
    title: isEn ? dham.nameEn || dham.nameHi : dham.nameHi,
    location: isEn
      ? dham.locationEn || dham.location
      : dham.locationHi || dham.location,
    tag: isEn
      ? dham.tagEn || "Supreme Dham"
      : dham.tagHi || "पावन धाम",
    counterText: isEn
      ? `Sacred Dham ${idx + 1} of ${dhams.length}`
      : `पावन धाम ${idx + 1} / ${dhams.length}`,
    description: isEn
      ? dham.descriptionEn || dham.descriptionHi
      : dham.descriptionHi,
    image: dham.imageUrl || dham.images?.[0] || "/assets/dham-padmavatipuri.jpg",
    mapUrl: dham.mapUrl,
    mapLabel: isEn ? "View on Google Maps" : "गूगल मैप्स",
  }));

  return (
    <SacredCarouselSection
      id="holy-dhams"
      badgeIcon={<Landmark className="w-3.5 h-3.5 text-[#B87A1E]" />}
      badgeText={isEn ? "Supreme Dhams" : "परम पावन धाम"}
      heading={
        isEn
          ? "Sacred Pilgrimages of Nijanand Sampradaya"
          : "श्री निजानंद सम्प्रदाय के पावन धाम"
      }
      subtitle={
        isEn
          ? "The prime historical pilgrimage seats of the Nijanand tradition, blessed by the footsteps and divine leelas of Mahamati Shri Prannath Ji."
          : "महामति श्री प्राणनाथ जी एवं सद्गुरु देवचन्द्र जी महाराज की पावन लीलाओं से सुशोभित निजानंद सम्प्रदाय के सर्वोच्च पावन धाम।"
      }
      items={items}
      sectionBackgroundClass="bg-gradient-to-b from-[#FDFDFC] via-[#FAF6F0] to-[#FDFDFC]"
      edgeFadeHex="#FDFDFC"
      detailsLabel={isEn ? "Details" : "विवरण"}
      getDotLabel={(idx) => `Go to dham ${idx + 1}`}
    />
  );
};
