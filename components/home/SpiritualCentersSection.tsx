"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import { Building2 } from "lucide-react";
import {
  SacredCarouselSection,
  SacredCarouselItem,
} from "@/components/home/SacredCarouselSection";

interface SpiritualCenter {
  id: string;
  nameHi: string;
  nameEn: string;
  locationHi: string;
  locationEn: string;
  descriptionHi: string;
  descriptionEn: string;
  image: string;
  mapUrl?: string;
}

const spiritualCenters: SpiritualCenter[] = [
  {
    id: "center-sadhauli",
    nameHi: "श्री निजानन्द आश्रम साढौली धाम",
    nameEn: "Shri Nijanand Ashram Sadhauli Dham",
    locationHi: "हरिद्वार, उत्तराखंड",
    locationEn: "Haridwar, Uttarakhand",
    descriptionHi:
      "यह पावन आश्रम श्री तारतम वाणी की चर्चा, ब्रह्मज्ञान, सत्संग एवं सुंदरसाथ की सेवा का आध्यात्मिक केंद्र है। यहाँ वाणी के मनन, ज्ञान की चर्चा और सत्संग के माध्यम से सुंदरसाथ को आध्यात्मिक चिंतन एवं ब्रह्मज्ञान से जुड़ने का अवसर प्राप्त होता है।",
    descriptionEn:
      "This sacred ashram is a spiritual sanctum for contemplation of Shri Tartam Vani, divine Brahmgyan, satsang, and loving service of Sundersaath. Seekers immerse in spiritual reflection and divine realization.",
    image: "/assets/sadhauli-mandir.jpg",
    mapUrl: "https://maps.app.goo.gl/n5oY9okf86WyuiKN9?g_st=com.google.maps.preview.copy",
  },
  {
    id: "center-gondar",
    nameHi: "श्री निजानन्द आश्रम, गोन्दर धाम",
    nameEn: "Shri Nijanand Ashram, Gondar Dham",
    locationHi: "करनाल, हरियाणा",
    locationEn: "Karnal, Haryana",
    descriptionHi:
      "यह आश्रम श्री तारतम वाणी की चर्चा, सत्संग एवं सुंदरसाथ की सेवा के लिए समर्पित है। यहाँ आध्यात्मिक वातावरण में वाणी का मनन, ब्रह्मज्ञान की चर्चा और सेवा-भाव को प्रोत्साहित किया जाता है। यह स्थान ज्ञान, प्रेम एवं समर्पण की भावना से सुंदरसाथ को जोड़ने का माध्यम है।",
    descriptionEn:
      "Dedicated to spiritual discourse, contemplation of Tartam Vani, and selfless service. In this sacred atmosphere, wisdom, love, and devotion unite Sundersaath in divine harmony.",
    image: "/assets/gondar-dham-ashram.jpg",
    mapUrl: "https://maps.app.goo.gl/SfovFCe281Gvku5X6?g_st=ic",
  },
  {
    id: "center-panna-seva",
    nameHi: "सेवा समिति भवन, पन्ना धाम",
    nameEn: "Seva Samiti Bhavan, Panna Dham",
    locationHi: "पन्ना, मध्य प्रदेश",
    locationEn: "Panna, Madhya Pradesh",
    descriptionHi:
      "यह सेवा केंद्र ब्रह्मज्ञान की चर्चा, सत्संग एवं सुंदरसाथ की सेवा के पावन भाव से जुड़ा है। पन्नाजी में आयोजित कार्यक्रमों में पधारे सुंदरसाथ के लिए भोजन-प्रसाद की सेवा करना इस केंद्र की विशेष सेवा है। प्रेम, विनम्रता एवं समर्पण के भाव से की जाने वाली भोजन-प्रसाद की सेवा, सुंदरसाथ के प्रति आत्मीयता और निष्काम सेवा-भाव का प्रतीक है। यह केंद्र ज्ञान-चर्चा, सत्संग और सेवाभाव के माध्यम से आध्यात्मिक एकता एवं प्रेम को प्रोत्साहित करता है।",
    descriptionEn:
      "This seva center is devoted to Brahmgyan discourses, satsang, and heartfelt service of Sundersaath. Providing Mahaprasad meal service with love, humility, and dedication during sacred gatherings at Panna Dham stands as a shining symbol of selfless love and spiritual unity.",
    image: "/assets/panna-seva-samiti.jpg",
    mapUrl: "https://maps.google.com/?q=Panna+Dham+Gummat+Ji",
  },
];

export const SpiritualCentersSection: React.FC = () => {
  const { language } = useI18n();
  const isEn = language === "en";

  const items: SacredCarouselItem[] = spiritualCenters.map((center, idx) => ({
    id: center.id,
    title: isEn ? center.nameEn : center.nameHi,
    location: isEn ? center.locationEn : center.locationHi,
    tag: isEn ? "Holy Ashram" : "पावन आश्रम",
    counterText: isEn
      ? `Center ${idx + 1} of ${spiritualCenters.length}`
      : `केंद्र ${idx + 1} / ${spiritualCenters.length}`,
    description: isEn ? center.descriptionEn : center.descriptionHi,
    image: center.image,
    mapUrl: center.mapUrl,
    mapLabel: isEn ? "View on Google Maps" : "गूगल मैप्स",
  }));

  return (
    <SacredCarouselSection
      id="spiritual-centers"
      badgeIcon={<Building2 className="w-3.5 h-3.5 text-[#B87A1E]" />}
      badgeText={isEn ? "Spiritual & Seva Centers" : "आध्यात्मिक सेवा केंद्र"}
      heading={
        isEn ? "Our Spiritual Wisdom & Seva Centers" : "हमारे आध्यात्मिक ज्ञान एवं सेवा केंद्र"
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
