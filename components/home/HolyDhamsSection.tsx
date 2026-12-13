"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import { Landmark } from "lucide-react";
import {
  SacredCarouselSection,
  SacredCarouselItem,
} from "@/components/home/SacredCarouselSection";

interface SacredDham {
  id: string;
  nameHi: string;
  nameEn: string;
  locationHi: string;
  locationEn: string;
  descriptionHi: string;
  descriptionEn: string;
  image: string;
  tagHi: string;
  tagEn: string;
  mapUrl: string;
}

const sacredDhams: SacredDham[] = [
  {
    id: "dham-padmavatipuri",
    nameHi: "श्री 5 पद्मावतीपुरी धाम — पन्ना, मध्य प्रदेश",
    nameEn: "Shri 5 Padmavatipuri Dham — Panna, Madhya Pradesh",
    locationHi: "पन्ना, मध्य प्रदेश",
    locationEn: "Panna, Madhya Pradesh",
    tagHi: "पावन मुक्ति पीठ",
    tagEn: "Sacred Mukti Peeth",
    descriptionHi:
      "श्री ५ पद्मावतीपुरी धाम पावन मुक्ति पीठ है। यह महामति श्री प्राणनाथ जी की लीलाभूमि है, जहाँ श्री गुम्मट जी के दर्शन और पावन परम्परा से हमारा हृदय अपने धाम धनी के प्रति प्रेम और श्रद्धा से भर उठता है। यह धाम हमारे निजानंद धर्म की अनमोल आध्यात्मिक धरोहर है।",
    descriptionEn:
      "Shri 5 Padmavatipuri Dham is the holy Mukti Peeth and divine Leelabhoomi of Mahamati Shri Prannath Ji. Darshan of Shri Gummat Ji fills the heart with supreme love and devotion. It stands as the priceless spiritual heritage of our Nijanand Dharma.",
    image: "/assets/dham-padmavatipuri.jpg",
    mapUrl: "https://maps.google.com/?q=Panna+Dham+Gummat+Ji",
  },
  {
    id: "dham-navtanpuri",
    nameHi: "श्री 5 नवतनपुरी धाम — जामनगर, गुजरात",
    nameEn: "Shri 5 Navtanpuri Dham — Jamnagar, Gujarat",
    locationHi: "जामनगर, गुजरात",
    locationEn: "Jamnagar, Gujarat",
    tagHi: "आद्य धर्मपीठ",
    tagEn: "Prime Dharmapeeth",
    descriptionHi:
      "श्री ५ नवतनपुरी धाम हमारे निजानंद सम्प्रदाय की आद्य धर्मपीठ है। इसी पावन भूमि से निजानंद सम्प्रदाय की जागनी का शुभारंभ हुआ। यह सद्गुरु श्री देवचन्द्र जी महाराज की पावन कर्मभूमि और महामति श्री प्राणनाथ जी के प्राकट्य से जुड़ा हमारा परम श्रद्धेय धाम है।",
    descriptionEn:
      "Shri 5 Navtanpuri Dham is the prime holy seat (Aadya Dharmapeeth) of our Nijanand Sampradaya, where the divine Jagni mission commenced. It is the sacred karma-bhoomi of Satguru Shri Devchandra Ji Maharaj and deeply revered for the manifestation of Mahamati Shri Prannath Ji.",
    image: "/assets/dham-navtanpuri.jpg",
    mapUrl: "https://maps.google.com/?q=Navtanpuri+Dham+Khijada+Mandir+Jamnagar",
  },
  {
    id: "dham-mahamangalapuri",
    nameHi: "श्री 5 महामंगलपुरी धाम — सूरत, गुजरात",
    nameEn: "Shri 5 Mahamangalapuri Dham — Surat, Gujarat",
    locationHi: "सूरत, गुजरात",
    locationEn: "Surat, Gujarat",
    tagHi: "पावन जागनी तीर्थ",
    tagEn: "Sacred Jagni Pilgrimage",
    descriptionHi:
      "श्री ५ महामंगलपुरी धाम हमारे निजानंद सम्प्रदाय का एक पावन धाम है। महामति श्री प्राणनाथ जी की जागनी यात्रा और दिव्य लीलाओं से जुड़ी यह भूमि हमारे लिए विशेष महत्त्व रखती है। इसकी पावन स्मृति हमारे हृदय में श्रद्धा, प्रेम और भक्ति का भाव जागृत करती है।",
    descriptionEn:
      "Shri 5 Mahamangalapuri Dham is a deeply revered pilgrimage in the Nijanand Sampradaya, sanctified by Mahamati Shri Prannath Ji's Jagni journey and divine leelas. Its sacred memory continuously awakens deep devotion, love, and spiritual reverence in our hearts.",
    image: "/assets/dham-mahamangalapuri.jpg",
    mapUrl: "https://maps.google.com/?q=Mahamangalapuri+Dham+Surat",
  },
];

export const HolyDhamsSection: React.FC = () => {
  const { language } = useI18n();
  const isEn = language === "en";

  const items: SacredCarouselItem[] = sacredDhams.map((dham, idx) => ({
    id: dham.id,
    title: isEn ? dham.nameEn : dham.nameHi,
    location: isEn ? dham.locationEn : dham.locationHi,
    tag: isEn ? dham.tagEn : dham.tagHi,
    counterText: isEn
      ? `Sacred Dham ${idx + 1} of ${sacredDhams.length}`
      : `पावन धाम ${idx + 1} / ${sacredDhams.length}`,
    description: isEn ? dham.descriptionEn : dham.descriptionHi,
    image: dham.image,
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
