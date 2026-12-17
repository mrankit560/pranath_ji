"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { store } from "@/lib/data/store";
import { AboutSectionContent } from "@/lib/data/types";
import { useI18n } from "@/lib/i18n/context";
import { Save, Sparkles, CheckCircle, ExternalLink } from "lucide-react";

function toFormState(c: AboutSectionContent) {
  return {
    titleHi: c.titleHi || "",
    titleEn: c.titleEn || "",
    welcomeHi: c.welcomeHi || "",
    welcomeEn: c.welcomeEn || "",
    subtitleHi: c.subtitleHi || "",
    subtitleEn: c.subtitleEn || "",
    purposeHeadingHi: c.purposeHeadingHi || "",
    purposeHeadingEn: c.purposeHeadingEn || "",
    purposeBodyHi: c.purposeBodyHi || "",
    purposeBodyEn: c.purposeBodyEn || "",
    questionsHeadingHi: c.questionsHeadingHi || "",
    questionsHeadingEn: c.questionsHeadingEn || "",
    questionsHi: (c.questionsHi || []).join("\n"),
    questionsEn: (c.questionsEn || []).join("\n"),
    tartamAnswerHi: c.tartamAnswerHi || "",
    tartamAnswerEn: c.tartamAnswerEn || "",
    servicesHeadingHi: c.servicesHeadingHi || "",
    servicesHeadingEn: c.servicesHeadingEn || "",
    servicesListHi: (c.servicesListHi || []).join("\n"),
    servicesListEn: (c.servicesListEn || []).join("\n"),
    messageHeadingHi: c.messageHeadingHi || "",
    messageHeadingEn: c.messageHeadingEn || "",
    messageQuoteHi: c.messageQuoteHi || "",
    messageQuoteEn: c.messageQuoteEn || "",
    messageCtaHi: c.messageCtaHi || "",
    messageCtaEn: c.messageCtaEn || "",
  };
}

export default function AdminAboutPage() {
  const { language } = useI18n();
  const isEn = language === "en";

  const [form, setForm] = useState(() => toFormState(store.getAboutContent()));
  const [activeTab, setActiveTab] = useState<"hi" | "en">("hi");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">("idle");
  const isDirtyRef = useRef(false);

  useEffect(() => {
    const syncIfClean = () => {
      if (!isDirtyRef.current) {
        setForm(toFormState(store.getAboutContent()));
      }
    };
    syncIfClean();
    const unsub = store.subscribe(syncIfClean);
    return () => unsub();
  }, []);

  const updateField = (key: keyof typeof form, value: string) => {
    isDirtyRef.current = true;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const updatedAbout: AboutSectionContent = {
      titleHi: form.titleHi,
      titleEn: form.titleEn,
      welcomeHi: form.welcomeHi,
      welcomeEn: form.welcomeEn,
      subtitleHi: form.subtitleHi,
      subtitleEn: form.subtitleEn,
      purposeHeadingHi: form.purposeHeadingHi,
      purposeHeadingEn: form.purposeHeadingEn,
      purposeBodyHi: form.purposeBodyHi,
      purposeBodyEn: form.purposeBodyEn,
      questionsHeadingHi: form.questionsHeadingHi,
      questionsHeadingEn: form.questionsHeadingEn,
      questionsHi: form.questionsHi
        .split("\n")
        .map((q) => q.trim())
        .filter(Boolean),
      questionsEn: form.questionsEn
        .split("\n")
        .map((q) => q.trim())
        .filter(Boolean),
      tartamAnswerHi: form.tartamAnswerHi,
      tartamAnswerEn: form.tartamAnswerEn,
      servicesHeadingHi: form.servicesHeadingHi,
      servicesHeadingEn: form.servicesHeadingEn,
      servicesListHi: form.servicesListHi
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      servicesListEn: form.servicesListEn
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      messageHeadingHi: form.messageHeadingHi,
      messageHeadingEn: form.messageHeadingEn,
      messageQuoteHi: form.messageQuoteHi,
      messageQuoteEn: form.messageQuoteEn,
      messageCtaHi: form.messageCtaHi,
      messageCtaEn: form.messageCtaEn,
    };

    store.updateAboutContent(updatedAbout);
    const ok = await store.saveToStorage("prannath_about_v2", updatedAbout);
    setIsSaving(false);
    if (ok) {
      isDirtyRef.current = false;
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } else {
      setSaveStatus("error");
    }
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-gold-gradient font-spiritual-heading">
            {isEn ? "About Ashram Content CMS" : "आश्रम परिचय सामग्री प्रबंधन"}
          </h1>
          <p className="text-xs text-ink/60 mt-1">
            {isEn
              ? "Edit About Ashram (/about) content in both Hindi and English: Purpose of Life, 6 Questions, Services & Message"
              : "आश्रम परिचय (/about) पृष्ठ की हिन्दी और अंग्रेज़ी सामग्री संपादित करें"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/about"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "View About on Site ↗" : "आश्रम परिचय देखें ↗"}</span>
          </Link>

          {saveStatus === "saved" && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-700 text-xs font-bold animate-fade-in">
              <CheckCircle className="w-4 h-4" />
              <span>{isEn ? "Saved to Server!" : "सर्वर डेटाबेस में सेव हो गया!"}</span>
            </div>
          )}
          {saveStatus === "error" && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-700 text-xs font-bold animate-fade-in">
              <span>{isEn ? "⚠️ Server save failed!" : "⚠️ सर्वर में सेव नहीं हो सका!"}</span>
            </div>
          )}
        </div>
      </div>

      {/* Hindi / English Tab Switcher */}
      <div className="inline-flex p-1 rounded-2xl bg-surface-sunk border border-line gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("hi")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "hi"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "text-ink/70 hover:text-gold-700"
          }`}
        >
          हिन्दी (Hindi Content)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("en")}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === "en"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "text-ink/70 hover:text-gold-700"
          }`}
        >
          English Content
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Heading & Welcome */}
        <div className="spiritual-glass-card rounded-2xl p-6 border border-line space-y-4">
          <div className="flex items-center gap-2 text-gold-700 pb-2 border-b border-line">
            <Sparkles className="w-4 h-4 text-gold-700" />
            <h3 className="text-sm font-bold uppercase tracking-wider">
              {isEn ? "1. Heading & Welcome Intro" : "१. शीर्षक व स्वागत संदेश"}
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "मुख्य शीर्षक (हिन्दी)" : "Main Title (English)"}
            </label>
            <input
              type="text"
              value={activeTab === "hi" ? form.titleHi : form.titleEn}
              onChange={(e) =>
                updateField(activeTab === "hi" ? "titleHi" : "titleEn", e.target.value)
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "स्वागत संदेश (हिन्दी)" : "Welcome Greeting (English)"}
            </label>
            <input
              type="text"
              value={activeTab === "hi" ? form.welcomeHi : form.welcomeEn}
              onChange={(e) =>
                updateField(activeTab === "hi" ? "welcomeHi" : "welcomeEn", e.target.value)
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari font-bold"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "परिचय विवरण (हिन्दी)" : "Intro Description (English)"}
            </label>
            <textarea
              rows={2}
              value={activeTab === "hi" ? form.subtitleHi : form.subtitleEn}
              onChange={(e) =>
                updateField(activeTab === "hi" ? "subtitleHi" : "subtitleEn", e.target.value)
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
            />
          </div>
        </div>

        {/* Section 2: Purpose of Human Life */}
        <div className="spiritual-glass-card rounded-2xl p-6 border border-line space-y-4">
          <div className="flex items-center gap-2 text-gold-700 pb-2 border-b border-line">
            <span className="text-gold-700 font-bold">✦</span>
            <h3 className="text-sm font-bold uppercase tracking-wider">
              {isEn ? "2. Purpose of Human Life" : "२. मानव जीवन का वास्तविक लक्ष्य"}
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "हेडिंग (हिन्दी)" : "Heading (English)"}
            </label>
            <input
              type="text"
              value={activeTab === "hi" ? form.purposeHeadingHi : form.purposeHeadingEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "purposeHeadingHi" : "purposeHeadingEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "मुख्य विवरण (हिन्दी)" : "Body Text (English)"}
            </label>
            <textarea
              rows={3}
              value={activeTab === "hi" ? form.purposeBodyHi : form.purposeBodyEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "purposeBodyHi" : "purposeBodyEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* Section 3: Questions & Tartam Answer */}
        <div className="spiritual-glass-card rounded-2xl p-6 border border-line space-y-4">
          <div className="flex items-center gap-2 text-gold-700 pb-2 border-b border-line">
            <span className="text-gold-700 font-bold">?</span>
            <h3 className="text-sm font-bold uppercase tracking-wider">
              {isEn ? "3. Existential Questions & Tartam Answer" : "३. अनादि काल के प्रश्न एवं उत्तर"}
            </h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi" ? "प्रश्नों की हेडिंग (हिन्दी)" : "Questions Heading (English)"}
            </label>
            <input
              type="text"
              value={activeTab === "hi" ? form.questionsHeadingHi : form.questionsHeadingEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "questionsHeadingHi" : "questionsHeadingEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi"
                ? "प्रश्नों की सूची (प्रत्येक पंक्ति में एक प्रश्न)"
                : "Questions List (One question per line)"}
            </label>
            <textarea
              rows={6}
              value={activeTab === "hi" ? form.questionsHi : form.questionsEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "questionsHi" : "questionsEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari font-mono leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi"
                ? "तारतम वाणी उत्तर पैराग्राफ (हिन्दी)"
                : "Tartam Vani Answer Paragraph (English)"}
            </label>
            <textarea
              rows={3}
              value={activeTab === "hi" ? form.tartamAnswerHi : form.tartamAnswerEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "tartamAnswerHi" : "tartamAnswerEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none leading-relaxed"
            />
          </div>
        </div>

        {/* Section 4: Services & Message */}
        <div className="spiritual-glass-card rounded-2xl p-6 border border-line space-y-4">
          <div className="flex items-center gap-2 text-gold-700 pb-2 border-b border-line">
            <span className="text-gold-700 font-bold">🪷</span>
            <h3 className="text-sm font-bold uppercase tracking-wider">
              {isEn ? "4. Services List & Sacred Message" : "४. हमारी सेवाएँ एवं संदेश"}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {activeTab === "hi" ? "सेवाएँ हेडिंग (हिन्दी)" : "Services Heading (English)"}
              </label>
              <input
                type="text"
                value={activeTab === "hi" ? form.servicesHeadingHi : form.servicesHeadingEn}
                onChange={(e) =>
                  updateField(
                    activeTab === "hi" ? "servicesHeadingHi" : "servicesHeadingEn",
                    e.target.value
                  )
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {activeTab === "hi" ? "संदेश शीर्षक (हिन्दी)" : "Message Heading (English)"}
              </label>
              <input
                type="text"
                value={activeTab === "hi" ? form.messageHeadingHi : form.messageHeadingEn}
                onChange={(e) =>
                  updateField(
                    activeTab === "hi" ? "messageHeadingHi" : "messageHeadingEn",
                    e.target.value
                  )
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gold-700 mb-1">
              {activeTab === "hi"
                ? "सेवाओं की सूची (प्रत्येक पंक्ति में एक सेवा)"
                : "Services List (One service per line)"}
            </label>
            <textarea
              rows={6}
              value={activeTab === "hi" ? form.servicesListHi : form.servicesListEn}
              onChange={(e) =>
                updateField(
                  activeTab === "hi" ? "servicesListHi" : "servicesListEn",
                  e.target.value
                )
              }
              className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari font-mono leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {activeTab === "hi" ? "पावन संदेश / सुविचार" : "Sacred Quote (English)"}
              </label>
              <textarea
                rows={2}
                value={activeTab === "hi" ? form.messageQuoteHi : form.messageQuoteEn}
                onChange={(e) =>
                  updateField(
                    activeTab === "hi" ? "messageQuoteHi" : "messageQuoteEn",
                    e.target.value
                  )
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none font-bold text-amber-700"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {activeTab === "hi"
                  ? "आह्वान / प्रेरणादायक पंक्ति"
                  : "Call to Action (English)"}
              </label>
              <textarea
                rows={2}
                value={activeTab === "hi" ? form.messageCtaHi : form.messageCtaEn}
                onChange={(e) =>
                  updateField(
                    activeTab === "hi" ? "messageCtaHi" : "messageCtaEn",
                    e.target.value
                  )
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-2 flex items-center gap-4">
          <button
            type="submit"
            disabled={isSaving}
            className="px-8 py-3 rounded-xl bg-gold-gradient text-on-gold font-bold text-sm shadow-gold-md hover:scale-105 transition-transform flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>
              {isSaving
                ? isEn
                  ? "Saving..."
                  : "सेव हो रहा है..."
                : isEn
                ? "Save & Publish to About Page"
                : "सेव करें व आश्रम परिचय पृष्ठ पर प्रकाशित करें"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
