"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { store } from "@/lib/data/store";
import { HolyDham } from "@/lib/data/types";
import { useI18n } from "@/lib/i18n/context";
import {
  Plus,
  Trash2,
  Edit3,
  ExternalLink,
  Save,
  X,
  Camera,
  Upload,
  CheckCircle,
  Star,
  Building2,
  Landmark,
} from "lucide-react";

const emptyForm = (nextOrder = 1) => ({
  sectionType: "center" as "center" | "dham",
  nameHi: "",
  nameEn: "",
  descriptionHi: "",
  descriptionEn: "",
  locationHi: "",
  locationEn: "",
  tagHi: "पावन आश्रम",
  tagEn: "Holy Ashram",
  mapUrl: "",
  imageUrl: "/assets/sadhauli-mandir.jpg",
  images: ["/assets/sadhauli-mandir.jpg"] as string[],
  order: nextOrder,
  featured: true,
});

export default function AdminDhamsPage() {
  const { language } = useI18n();
  const isEn = language === "en";

  const [dhams, setDhams] = useState<HolyDham[]>(() => store.getDhams());
  const [filterType, setFilterType] = useState<"all" | "center" | "dham">("all");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<HolyDham | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);

  const [form, setForm] = useState(() => emptyForm(store.getDhams().length + 1));
  const [newImageUrl, setNewImageUrl] = useState("");

  useEffect(() => {
    setDhams(store.getDhams());
    const unsub = store.subscribe(() => {
      setDhams(store.getDhams());
    });
    return () => unsub();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleAddImageUrl = () => {
    if (!newImageUrl.trim()) return;
    const updated = [...form.images, newImageUrl.trim()];
    setForm({
      ...form,
      images: updated,
      imageUrl: form.imageUrl || newImageUrl.trim(),
    });
    setNewImageUrl("");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploadingImages(true);
    const newUploadedUrls: string[] = [];

    try {
      for (const file of Array.from(files)) {
        if (!file.type.startsWith("image/")) continue;
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        if (res.ok) {
          const json = await res.json();
          if (json.url) {
            newUploadedUrls.push(json.url);
          }
        }
      }

      if (newUploadedUrls.length > 0) {
        setForm((prev) => {
          const updated = [...prev.images, ...newUploadedUrls];
          return {
            ...prev,
            images: updated,
            imageUrl: prev.imageUrl || newUploadedUrls[0],
          };
        });
        showToast(
          isEn
            ? `✓ ${newUploadedUrls.length} image(s) uploaded successfully!`
            : `✓ ${newUploadedUrls.length} तस्वीर(ें) सफलतापूर्वक अपलोड हो गई!`
        );
      }
    } catch (err) {
      console.error("Dham image upload failed:", err);
      showToast(isEn ? "Failed to upload images" : "तस्वीरें अपलोड करने में त्रुटि");
    } finally {
      setIsUploadingImages(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (indexToRemove: number) => {
    const updated = form.images.filter((_, idx) => idx !== indexToRemove);
    const fallbackImg = "/assets/sadhauli-mandir.jpg";
    const newCover =
      form.images[indexToRemove] === form.imageUrl
        ? updated[0] || fallbackImg
        : form.imageUrl;

    setForm({
      ...form,
      images: updated.length > 0 ? updated : [fallbackImg],
      imageUrl: newCover,
    });
  };

  const handleSetCover = (imgUrl: string) => {
    setForm({ ...form, imageUrl: imgUrl });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const validImages =
      form.images && form.images.length > 0
        ? form.images.filter((img) => img.trim() !== "")
        : [form.imageUrl || "/assets/sadhauli-mandir.jpg"];

    const primaryCover =
      form.imageUrl || validImages[0] || "/assets/sadhauli-mandir.jpg";
    const displayLocation =
      form.locationEn.trim() || form.locationHi.trim();

    const payload = {
      sectionType: form.sectionType,
      nameHi: form.nameHi,
      nameEn: form.nameEn,
      descriptionHi: form.descriptionHi,
      descriptionEn: form.descriptionEn,
      location: displayLocation,
      locationHi: form.locationHi || form.locationEn,
      locationEn: form.locationEn || form.locationHi,
      tagHi: form.tagHi,
      tagEn: form.tagEn,
      mapUrl: form.mapUrl,
      imageUrl: primaryCover,
      images: validImages,
      order: Number(form.order) || 1,
      featured: form.featured,
    };

    if (editingId) {
      store.updateDham(editingId, payload);
      const ok = await store.saveToStorage("prannath_dhams_v2", store.getDhams());
      showToast(
        ok
          ? isEn
            ? `✓ "${form.nameEn || form.nameHi}" updated and saved to server database!`
            : `✓ "${form.nameHi}" सर्वर डेटाबेस में सुरक्षित होकर होमपेज पर प्रकाशित हो गया!`
          : isEn
          ? "⚠️ Server database save failed! Check Cloudflare R2/KV bindings."
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!"
      );
      setHighlightedId(editingId);
      setEditingId(null);
    } else {
      const created = store.addDham(payload);
      const ok = await store.saveToStorage("prannath_dhams_v2", store.getDhams());
      setHighlightedId(created.id);
      showToast(
        ok
          ? isEn
            ? `✓ "${form.nameEn || form.nameHi}" added and saved to server database!`
            : `✓ "${form.nameHi}" सर्वर डेटाबेस में जुड़ गया!`
          : isEn
          ? "⚠️ Server database save failed! Check Cloudflare R2/KV bindings."
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!"
      );
    }

    const refreshed = store.getDhams();
    setDhams(refreshed);
    setIsSaving(false);
    setShowAddForm(false);
    setForm(emptyForm(refreshed.length + 1));
  };

  const handleEdit = (dham: HolyDham) => {
    setEditingId(dham.id);
    const existingImages =
      dham.images && dham.images.length > 0
        ? dham.images
        : [dham.imageUrl || "/assets/sadhauli-mandir.jpg"];

    const sectionType = dham.sectionType === "dham" ? "dham" : "center";

    setForm({
      sectionType,
      nameHi: dham.nameHi || "",
      nameEn: dham.nameEn || "",
      descriptionHi: dham.descriptionHi || "",
      descriptionEn: dham.descriptionEn || "",
      locationHi: dham.locationHi || dham.location || "",
      locationEn: dham.locationEn || dham.location || "",
      tagHi:
        dham.tagHi ||
        (sectionType === "dham" ? "पावन धाम" : "पावन आश्रम"),
      tagEn:
        dham.tagEn ||
        (sectionType === "dham" ? "Supreme Dham" : "Holy Ashram"),
      mapUrl: dham.mapUrl || "",
      imageUrl: dham.imageUrl || existingImages[0],
      images: existingImages,
      order: dham.order || 1,
      featured: dham.featured ?? true,
    });
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;
    const name = deleteCandidate.nameHi || deleteCandidate.nameEn;
    setIsSaving(true);
    store.deleteDham(deleteCandidate.id);
    const ok = await store.saveToStorage("prannath_dhams_v2", store.getDhams());
    setDhams(store.getDhams());
    setIsSaving(false);
    setDeleteCandidate(null);
    showToast(
      ok
        ? isEn
          ? `✓ "${name}" deleted from server database.`
          : `✓ "${name}" सर्वर डेटाबेस से हटा दिया गया।`
        : isEn
        ? "⚠️ Failed to delete from server database."
        : "⚠️ सर्वर डेटाबेस से हटाने में त्रुटि!"
    );
  };

  const visibleDhams = dhams.filter((d) => {
    if (filterType === "all") return true;
    const type = d.sectionType === "dham" ? "dham" : "center";
    return type === filterType;
  });

  const centersCount = dhams.filter((d) => d.sectionType !== "dham").length;
  const supremeCount = dhams.filter((d) => d.sectionType === "dham").length;

  return (
    <div className="space-y-6 max-w-6xl">
      {/* In-App Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-scrim/55 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="spiritual-glass-card rounded-3xl max-w-md w-full p-6 border-2 border-red-500/50 shadow-2xl bg-surface-2 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-700 flex items-center justify-center mx-auto border border-red-500/40">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink mb-1">
                {isEn ? "Delete Entry?" : "प्रविष्टि हटाएं?"}
              </h3>
              <p className="text-xs text-ink/70 leading-relaxed">
                {isEn
                  ? `Are you sure you want to delete "${deleteCandidate.nameEn || deleteCandidate.nameHi}"?`
                  : `क्या आप वाकई "${deleteCandidate.nameHi}" को हटाना चाहते हैं?`}
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={confirmDelete}
                className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-lg transition-all"
              >
                {isEn ? "Yes, Delete Now" : "हाँ, तुरंत हटाएं"}
              </button>
              <button
                type="button"
                onClick={() => setDeleteCandidate(null)}
                className="px-5 py-2.5 rounded-xl bg-card border border-line text-ink/80 text-xs font-semibold hover:bg-white/5"
              >
                {isEn ? "Cancel" : "रद्द करें"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification Alert */}
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-3 p-4 rounded-2xl bg-gradient-to-r from-emerald-100 to-surface-2 border-2 border-emerald-400 shadow-2xl animate-bounce-short">
          <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-700 flex items-center justify-center border border-emerald-400">
            <CheckCircle className="w-5 h-5 text-emerald-700" />
          </div>
          <div>
            <div className="text-xs font-bold text-emerald-700">
              {isEn ? "Database Updated" : "डेटाबेस अपडेट"}
            </div>
            <div className="text-xs text-ink font-medium">{toastMessage}</div>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="p-1 rounded-lg hover:bg-white/10 text-emerald-700 ml-2"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-gold-gradient font-spiritual-heading">
            {isEn
              ? "Holy Dhams & Spiritual Centers CMS"
              : "पवित्र धाम एवं साधना केंद्र प्रबंधन"}
          </h1>
          <p className="text-xs text-ink/60 mt-1">
            {isEn
              ? "Directly powers both homepage carousels: Spiritual & Seva Centers and Supreme Dhams"
              : "होमपेज के दोनों कैरोसेल स्लाइडर (आध्यात्मिक सेवा केंद्र एवं परम पावन धाम) को यहाँ से सीधे संपादित करें"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/#spiritual-centers"
            target="_blank"
            className="px-3 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "Centers Carousel ↗" : "सेवा केंद्र देखें ↗"}</span>
          </Link>

          <Link
            href="/#holy-dhams"
            target="_blank"
            className="px-3 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "Dhams Carousel ↗" : "पावन धाम देखें ↗"}</span>
          </Link>

          <button
            onClick={() => {
              if (showAddForm) {
                setShowAddForm(false);
                setEditingId(null);
              } else {
                setEditingId(null);
                setForm(emptyForm(dhams.length + 1));
                setShowAddForm(true);
              }
            }}
            className="px-4 py-2 rounded-xl bg-gold-gradient text-on-gold text-xs font-bold flex items-center gap-1.5 shadow-gold-sm hover:scale-105 transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>
              {showAddForm
                ? isEn
                  ? "Close Form"
                  : "फॉर्म बंद करें"
                : isEn
                ? "Add Center / Dham"
                : "नया केंद्र / धाम जोड़ें"}
            </span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            filterType === "all"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card border border-line text-ink/75 hover:text-gold-700"
          }`}
        >
          {isEn ? `All (${dhams.length})` : `सभी (${dhams.length})`}
        </button>
        <button
          type="button"
          onClick={() => setFilterType("center")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
            filterType === "center"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card border border-line text-ink/75 hover:text-gold-700"
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>
            {isEn
              ? `Spiritual Centers (${centersCount})`
              : `आध्यात्मिक सेवा केंद्र (${centersCount})`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setFilterType("dham")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
            filterType === "dham"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card border border-line text-ink/75 hover:text-gold-700"
          }`}
        >
          <Landmark className="w-3.5 h-3.5" />
          <span>
            {isEn
              ? `Supreme Dhams (${supremeCount})`
              : `परम पावन धाम (${supremeCount})`}
          </span>
        </button>
      </div>

      {/* Add / Edit Form */}
      {showAddForm && (
        <form
          onSubmit={handleSave}
          className="spiritual-glass-card rounded-3xl p-6 sm:p-8 border border-line space-y-6 animate-fade-in shadow-2xl bg-surface-2/80"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-base font-bold text-gold-700 font-spiritual-heading">
              {editingId
                ? isEn
                  ? "Edit Center / Dham Details"
                  : "केंद्र / धाम विवरण संपादित करें"
                : isEn
                ? "Add New Center or Holy Dham"
                : "नया केंद्र या पावन धाम जोड़ें"}
            </h2>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setShowAddForm(false);
              }}
              className="p-1 rounded-lg hover:bg-white/10 text-ink/70"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Homepage Carousel Section *" : "होमपेज सेक्शन *"}
              </label>
              <select
                value={form.sectionType}
                onChange={(e) => {
                  const nextType = e.target.value as "center" | "dham";
                  setForm({
                    ...form,
                    sectionType: nextType,
                    tagHi: nextType === "dham" ? "पावन धाम" : "पावन आश्रम",
                    tagEn: nextType === "dham" ? "Supreme Dham" : "Holy Ashram",
                  });
                }}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              >
                <option value="center">
                  {isEn
                    ? "Spiritual & Seva Centers"
                    : "आध्यात्मिक सेवा केंद्र"}
                </option>
                <option value="dham">
                  {isEn
                    ? "Supreme Dhams (Nijanand Sampradaya)"
                    : "परम पावन धाम (निजानंद सम्प्रदाय)"}
                </option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Tag / Badge (Hindi)" : "टैग / पहचान (हिन्दी)"}
              </label>
              <input
                type="text"
                value={form.tagHi}
                onChange={(e) => setForm({ ...form, tagHi: e.target.value })}
                placeholder="पावन आश्रम / आद्य धर्मपीठ"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Tag / Badge (English)" : "टैग / पहचान (English)"}
              </label>
              <input
                type="text"
                value={form.tagEn}
                onChange={(e) => setForm({ ...form, tagEn: e.target.value })}
                placeholder="Holy Ashram / Prime Dharmapeeth"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Name (Hindi) *" : "नाम (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={form.nameHi}
                onChange={(e) => setForm({ ...form, nameHi: e.target.value })}
                placeholder="उदा. श्री निजानन्द आश्रम साढौली धाम"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Name (English) *" : "नाम (अंग्रेज़ी) *"}
              </label>
              <input
                type="text"
                required
                value={form.nameEn}
                onChange={(e) => setForm({ ...form, nameEn: e.target.value })}
                placeholder="e.g. Shri Nijanand Ashram Sadhauli Dham"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Location (Hindi) *" : "स्थान (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={form.locationHi}
                onChange={(e) => setForm({ ...form, locationHi: e.target.value })}
                placeholder="हरिद्वार, उत्तराखंड"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Location (English) *" : "स्थान (English) *"}
              </label>
              <input
                type="text"
                required
                value={form.locationEn}
                onChange={(e) => setForm({ ...form, locationEn: e.target.value })}
                placeholder="Haridwar, Uttarakhand"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Google Maps URL *" : "गूगल मैप्स लिंक *"}
              </label>
              <input
                type="text"
                required
                value={form.mapUrl}
                onChange={(e) => setForm({ ...form, mapUrl: e.target.value })}
                placeholder="https://maps.app.goo.gl/..."
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Display Order" : "प्रदर्शन क्रम"}
              </label>
              <input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) =>
                  setForm({ ...form, order: Number(e.target.value) })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Photo Gallery & Cover Selector */}
          <div className="p-4 sm:p-5 rounded-2xl bg-surface-sunk/70 border border-line space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-xs font-bold text-gold-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Camera className="w-4 h-4 text-gold-700" />
                  <span>
                    {isEn
                      ? "Card Photo & Gallery"
                      : "कवर फोटो एवं गैलरी"}
                  </span>
                </h3>
                <p className="text-[11px] text-ink/60">
                  {isEn
                    ? "Upload photos and choose the cover image shown in the homepage carousel"
                    : "फोटो अपलोड करें और होमपेज स्लाइडर के लिए मुख्य कवर फोटो चुनें"}
                </p>
              </div>

              <label
                className={`cursor-pointer px-3 py-1.5 rounded-xl bg-gold-gradient text-on-gold text-xs font-bold flex items-center gap-1.5 shadow-gold-sm hover:scale-105 transition-transform self-start sm:self-auto ${
                  isUploadingImages ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <Upload
                  className={`w-3.5 h-3.5 ${
                    isUploadingImages ? "animate-spin" : ""
                  }`}
                />
                <span>
                  {isUploadingImages
                    ? isEn
                      ? "Uploading..."
                      : "अपलोड हो रहा है..."
                    : isEn
                    ? "Upload Photos"
                    : "तस्वीरें अपलोड करें"}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  disabled={isUploadingImages}
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            {/* Quick URL Input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                placeholder={
                  isEn
                    ? "Or paste image web URL (https://...)"
                    : "या वेब फोटो लिंक (URL) पेस्ट करें"
                }
                className="flex-1 p-2 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-4 py-2 rounded-xl bg-gold-500/20 border border-line text-gold-700 text-xs font-bold hover:bg-gold-500/30"
              >
                {isEn ? "Add URL" : "जोड़ें"}
              </button>
            </div>

            {/* Gallery Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3 pt-2">
              {form.images.map((img, idx) => {
                const isCover = form.imageUrl === img;
                return (
                  <div
                    key={idx}
                    className={`group relative rounded-xl overflow-hidden aspect-[4/3] bg-scrim/60 border-2 transition-all ${
                      isCover
                        ? "border-gold-400 ring-2 ring-gold-400/40 shadow-lg"
                        : "border-line hover:border-gold-500/50"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Dham Photo ${idx + 1}`}
                      fill
                      className="object-cover"
                    />

                    {isCover && (
                      <div className="absolute top-1 left-1 px-1.5 py-0.5 rounded bg-gold-500 text-on-gold text-[9px] font-extrabold flex items-center gap-0.5 shadow">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        <span>COVER</span>
                      </div>
                    )}

                    <div className="absolute inset-0 bg-scrim/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 p-1">
                      {!isCover && (
                        <button
                          type="button"
                          onClick={() => handleSetCover(img)}
                          className="px-2 py-1 rounded bg-gold-gradient text-on-gold text-[10px] font-bold shadow hover:scale-105"
                        >
                          {isEn ? "Make Cover" : "कवर बनाएं"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        className="p-1 rounded-lg bg-red-600/80 text-white hover:bg-red-600"
                        title={isEn ? "Remove" : "हटाएं"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn
                  ? "Description & Importance (Hindi) *"
                  : "परिचय एवं आध्यात्मिक महत्व (हिन्दी) *"}
              </label>
              <textarea
                rows={4}
                required
                value={form.descriptionHi}
                onChange={(e) =>
                  setForm({ ...form, descriptionHi: e.target.value })
                }
                placeholder="इस पावन धाम का परिचय एवं साधना महत्व..."
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn
                  ? "Description & Importance (English) *"
                  : "परिचय एवं महत्व (English) *"}
              </label>
              <textarea
                rows={4}
                required
                value={form.descriptionEn}
                onChange={(e) =>
                  setForm({ ...form, descriptionEn: e.target.value })
                }
                placeholder="Sacred importance and details shown when tapping the card..."
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-2 border-t border-line">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm flex items-center gap-1.5 disabled:opacity-50 disabled:pointer-events-none hover:scale-105 transition-transform"
            >
              <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
              <span>
                {isSaving
                  ? isEn
                    ? "Saving to Database..."
                    : "डेटाबेस में सहेजा जा रहा है..."
                  : editingId
                  ? isEn
                    ? "Update Entry"
                    : "अपडेट करें"
                  : isEn
                  ? "Save Entry"
                  : "सेव करें"}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-xs text-ink/70 disabled:opacity-50"
            >
              {isEn ? "Cancel" : "रद्द करें"}
            </button>
          </div>
        </form>
      )}

      {/* Dhams List Table */}
      <div className="spiritual-glass-card rounded-2xl overflow-hidden border border-line shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-surface-sunk border-b border-line text-gold-700 uppercase tracking-wider font-semibold">
              <tr>
                <th className="p-3.5">{isEn ? "Cover & Name" : "कवर फोटो व नाम"}</th>
                <th className="p-3.5">{isEn ? "Section" : "सेक्शन"}</th>
                <th className="p-3.5">{isEn ? "Location" : "स्थान"}</th>
                <th className="p-3.5">{isEn ? "Google Maps" : "गूगल मैप्स"}</th>
                <th className="p-3.5 text-right">{isEn ? "Actions" : "कार्य"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {visibleDhams.map((dham) => {
                const coverPhoto =
                  dham.imageUrl || dham.images?.[0] || "/assets/sadhauli-mandir.jpg";
                const isHighlighted = highlightedId === dham.id;
                const isSupreme = dham.sectionType === "dham";

                return (
                  <tr
                    key={dham.id}
                    className={`transition-colors ${
                      isHighlighted
                        ? "bg-amber-500/20 ring-1 ring-gold-400"
                        : "hover:bg-gold-500/5"
                    }`}
                  >
                    <td className="p-3.5 flex items-center gap-3">
                      <div className="relative w-12 h-10 rounded-lg overflow-hidden bg-black flex-shrink-0 border border-line">
                        <Image
                          src={coverPhoto}
                          alt={dham.nameHi}
                          fill
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <span className="font-bold text-ink block truncate">
                          {isEn ? dham.nameEn : dham.nameHi}
                        </span>
                        <span className="text-[10px] text-gold-muted block truncate">
                          #{dham.order} •{" "}
                          {isEn
                            ? dham.tagEn || (isSupreme ? "Supreme Dham" : "Holy Ashram")
                            : dham.tagHi || (isSupreme ? "पावन धाम" : "पावन आश्रम")}
                        </span>
                      </div>
                    </td>

                    <td className="p-3.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 border ${
                          isSupreme
                            ? "bg-amber-500/15 border-amber-400/50 text-amber-800"
                            : "bg-gold-500/15 border-gold-400/45 text-gold-700"
                        }`}
                      >
                        {isSupreme ? (
                          <Landmark className="w-3 h-3" />
                        ) : (
                          <Building2 className="w-3 h-3" />
                        )}
                        <span>
                          {isSupreme
                            ? isEn
                              ? "Supreme Dham"
                              : "परम पावन धाम"
                            : isEn
                            ? "Spiritual Center"
                            : "सेवा केंद्र"}
                        </span>
                      </span>
                    </td>

                    <td className="p-3.5 text-ink/80">
                      {isEn
                        ? dham.locationEn || dham.location
                        : dham.locationHi || dham.location}
                    </td>

                    <td className="p-3.5">
                      <a
                        href={dham.mapUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-amber-700 hover:underline flex items-center gap-1 font-semibold"
                      >
                        <span>{isEn ? "View Map" : "मैप लिंक"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </td>

                    <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleEdit(dham)}
                        className="p-1.5 rounded-lg border border-line text-gold-700 hover:bg-gold-500/20 hover:scale-105 transition-all shadow-sm"
                        title={isEn ? "Edit" : "संपादित करें"}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteCandidate(dham)}
                        className="p-1.5 rounded-lg border border-red-500/30 text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all shadow-sm"
                        title={isEn ? "Delete" : "हटाएं"}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
