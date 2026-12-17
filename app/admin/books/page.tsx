"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { store } from "@/lib/data/store";
import { Book } from "@/lib/data/types";
import { useI18n } from "@/lib/i18n/context";
import { Plus, Trash2, Edit3, BookOpen, Save, X, Download, CheckCircle, ExternalLink } from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { PdfUploadField } from "@/components/admin/PdfUploadField";

const createEmptyBookForm = () => ({
  titleHi: "",
  titleEn: "",
  authorHi: "साढौली धाम शोध पीठ",
  authorEn: "Sadhauli Dham Research Cell",
  descriptionHi: "",
  descriptionEn: "",
  category: "bitak_saheb" as Book["category"],
  language: "hi" as Book["language"],
  coverUrl: "/assets/logo-emblem.png",
  pdfUrl: "/assets/shri-bitak-saheb.pdf",
  pages: 200,
  bookBlogHi: "",
  bookBlogEn: "",
  featured: false,
  published: true,
});

export default function AdminBooksPage() {
  const { language } = useI18n();
  const isEn = language === "en";

  const [books, setBooks] = useState<Book[]>(() => store.getBooks());
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Book | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [form, setForm] = useState(createEmptyBookForm);

  useEffect(() => {
    setBooks(store.getBooks());
    const unsub = store.subscribe(() => {
      setBooks(store.getBooks());
    });
    return () => unsub();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    let savedId = editingId;

    if (editingId) {
      store.updateBook(editingId, {
        titleHi: form.titleHi,
        titleEn: form.titleEn,
        authorHi: form.authorHi,
        authorEn: form.authorEn,
        descriptionHi: form.descriptionHi,
        descriptionEn: form.descriptionEn,
        category: form.category,
        language: form.language,
        coverUrl: form.coverUrl,
        pdfUrl: form.pdfUrl,
        pages: Number(form.pages),
        bookBlogHi: form.bookBlogHi,
        bookBlogEn: form.bookBlogEn,
        featured: form.featured,
        published: form.published,
      });
      const saveSuccess = await store.saveToStorage("prannath_books_v2", store.getBooks());
      showToast(
        saveSuccess
          ? isEn
            ? `✓ Book "${form.titleEn || form.titleHi}" updated and saved to server database!`
            : `✓ पुस्तक "${form.titleHi}" सर्वर डेटाबेस में सुरक्षित हो गई!`
          : isEn
          ? "⚠️ Server database save failed! Check Cloudflare R2/KV bindings."
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!"
      );
      setHighlightedId(editingId);
      setEditingId(null);
    } else {
      const created = store.addBook({
        titleHi: form.titleHi,
        titleEn: form.titleEn,
        authorHi: form.authorHi,
        authorEn: form.authorEn,
        descriptionHi: form.descriptionHi,
        descriptionEn: form.descriptionEn,
        category: form.category,
        language: form.language,
        coverUrl: form.coverUrl,
        pdfUrl: form.pdfUrl,
        pages: Number(form.pages),
        bookBlogHi: form.bookBlogHi,
        bookBlogEn: form.bookBlogEn,
        featured: form.featured,
        published: form.published,
      });
      savedId = created.id;
      const saveSuccess = await store.saveToStorage("prannath_books_v2", store.getBooks());
      setHighlightedId(created.id);
      showToast(
        saveSuccess
          ? isEn
            ? `✓ New Book "${form.titleEn || form.titleHi}" added and saved to server database!`
            : `✓ नई पुस्तक "${form.titleHi}" सर्वर डेटाबेस में जुड़ गई!`
          : isEn
          ? "⚠️ Server database save failed! Check Cloudflare R2/KV bindings."
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!"
      );
    }

    setBooks(store.getBooks());
    setIsSaving(false);
    setShowAddForm(false);

    setForm({
      titleHi: "",
      titleEn: "",
      authorHi: "साढौली धाम शोध पीठ",
      authorEn: "Sadhauli Dham Research Cell",
      descriptionHi: "",
      descriptionEn: "",
      category: "bitak_saheb",
      language: "hi",
      coverUrl: "/assets/logo-emblem.png",
      pdfUrl: "/assets/shri-bitak-saheb.pdf",
      pages: 200,
      bookBlogHi: "",
      bookBlogEn: "",
      featured: false,
      published: true,
    });
  };

  const handleEdit = (book: Book) => {
    setEditingId(book.id);
    setForm({
      titleHi: book.titleHi || "",
      titleEn: book.titleEn || "",
      authorHi: book.authorHi || "साढौली धाम शोध पीठ",
      authorEn: book.authorEn || "Sadhauli Dham Research Cell",
      descriptionHi: book.descriptionHi || "",
      descriptionEn: book.descriptionEn || "",
      category: book.category || "bitak_saheb",
      language: book.language || "hi",
      coverUrl: book.coverUrl || "/assets/logo-emblem.png",
      pdfUrl: book.pdfUrl || "",
      pages: book.pages || 200,
      bookBlogHi: book.bookBlogHi || "",
      bookBlogEn: book.bookBlogEn || "",
      featured: book.featured || false,
      published: book.published ?? true,
    });
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;
    const title = deleteCandidate.titleHi || deleteCandidate.titleEn;
    setIsSaving(true);
    store.deleteBook(deleteCandidate.id);
    const ok = await store.saveToStorage("prannath_books_v2", store.getBooks());
    setBooks(store.getBooks());
    setIsSaving(false);
    setDeleteCandidate(null);
    showToast(
      ok
        ? isEn
          ? `✓ Book "${title}" deleted from server database.`
          : `✓ पुस्तक "${title}" सर्वर डेटाबेस से हटा दी गई।`
        : isEn
        ? "⚠️ Failed to delete book from server database."
        : "⚠️ सर्वर डेटाबेस से पुस्तक हटाने में त्रुटि!"
    );
  };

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
                {isEn ? "Delete PDF Book?" : "पुस्तक हटाएं?"}
              </h3>
              <p className="text-xs text-ink/70 leading-relaxed">
                {isEn
                  ? `Are you sure you want to permanently delete "${deleteCandidate.titleEn || deleteCandidate.titleHi}"?`
                  : `क्या आप वाकई "${deleteCandidate.titleHi}" को डेटाबेस से हटाना चाहते हैं?`}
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
            <div className="text-xs text-ink font-medium">
              {toastMessage}
            </div>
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
            {isEn ? "Literature CMS (Books & Sacred Granths)" : "साहित्य एवं पावन ग्रंथ प्रबंधन"}
          </h1>
          <p className="text-xs text-ink/60 mt-1">
            {isEn
              ? "Manage sacred scriptures (Shri Bitak Saheb, Tartam Vani, and Granths) with PDF uploads, interactive chapters, and reader reviews"
              : "श्री बीतक साहेब, तारतम वाणी एवं पावन ग्रंथों को PDF संकलन, अध्याय विवरण एवं समीक्षा सहित प्रबंधित करें"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/library"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "View Literature on Site ↗" : "साहित्य देखें ↗"}</span>
          </Link>

          <button
            onClick={() => {
              if (showAddForm) {
                setShowAddForm(false);
                setEditingId(null);
              } else {
                setEditingId(null);
                setForm(createEmptyBookForm());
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
                ? "Add New Book"
                : "नई पुस्तक जोड़ें"}
            </span>
          </button>
        </div>
      </div>

      {/* Add / Edit Book Form */}
      {showAddForm && (
        <form
          onSubmit={handleSave}
          className="spiritual-glass-card rounded-3xl p-6 sm:p-8 border border-line space-y-5 animate-fade-in shadow-2xl bg-surface-2/80"
        >
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-base font-bold text-gold-700 font-spiritual-heading">
              {editingId
                ? isEn
                  ? "Edit PDF Book Details"
                  : "पुस्तक विवरण संपादित करें"
                : isEn
                ? "Add New PDF Book to Library"
                : "ग्रंथालय में नई PDF पुस्तक जोड़ें"}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Book Title (Hindi) *" : "पुस्तक शीर्षक (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={form.titleHi}
                onChange={(e) => setForm({ ...form, titleHi: e.target.value })}
                placeholder="उदा. श्री बीतक साहेब (प्रामाणिक संस्करण)"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Book Title (English)" : "पुस्तक शीर्षक (अंग्रेज़ी)"}
              </label>
              <input
                type="text"
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                placeholder="e.g. Shri Bitak Saheb"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Category *" : "श्रेणी *"}
              </label>
              <select
                value={
                  form.category === "bitak_saheb" || form.category === "tartam_vani"
                    ? form.category
                    : "other"
                }
                onChange={(e) => setForm({ ...form, category: e.target.value as Book["category"] })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              >
                <option value="bitak_saheb">{isEn ? "Shri Bitak Saheb" : "श्री बीतक साहेब"}</option>
                <option value="tartam_vani">{isEn ? "Tartam Vani" : "तारतम वाणी"}</option>
                <option value="other">{isEn ? "Other Sacred Books" : "अन्य पावन पुस्तकें"}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Author / Research Cell (Hindi)" : "लेखक / शोध पीठ (हिन्दी)"}
              </label>
              <input
                type="text"
                value={form.authorHi}
                onChange={(e) => setForm({ ...form, authorHi: e.target.value })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Page Count" : "कुल पृष्ठ संख्या"}
              </label>
              <input
                type="number"
                value={form.pages}
                onChange={(e) => setForm({ ...form, pages: Number(e.target.value) })}
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          {/* Book Cover Image & PDF Document Upload Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ImageUploadField
              label={isEn ? "Book Cover Image (Local Upload / URL)" : "पुस्तक मुखपृष्ठ (कवर फोटो)"}
              value={form.coverUrl}
              onChange={(url) => setForm({ ...form, coverUrl: url })}
              recommendedSize="600 × 900 px (3:4 Book Ratio)"
              aspectRatio="3:4 (पोर्ट्रेट पुस्तक)"
              maxSizeMB={4}
            />

            <PdfUploadField
              label={isEn ? "Scripture PDF File (Upload / Link) *" : "शास्त्र PDF ग्रन्थ (अपलोड / लिंक) *"}
              value={form.pdfUrl}
              onChange={(url) => setForm({ ...form, pdfUrl: url })}
              maxSizeMB={50}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Short Summary / Overview (Hindi)" : "संक्षिप्त सारांश / परिचय (हिन्दी)"}
              </label>
              <textarea
                rows={2}
                value={form.descriptionHi}
                onChange={(e) => setForm({ ...form, descriptionHi: e.target.value })}
                placeholder="पुस्तक का संक्षिप्त परिचय..."
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Short Summary / Overview (English)" : "संक्षिप्त सारांश (English)"}
              </label>
              <textarea
                rows={2}
                value={form.descriptionEn}
                onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                placeholder="Brief introduction to this scripture..."
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Book Blog / Review Editor */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-surface-sunk/70 border border-line space-y-2">
              <label className="block text-xs font-bold text-amber-700">
                {isEn
                  ? "Book Review / Little Blog (Hindi)"
                  : "पुस्तक समीक्षा व परिचय ब्लॉग [हिन्दी]"}
              </label>
              <textarea
                rows={4}
                value={form.bookBlogHi}
                onChange={(e) => setForm({ ...form, bookBlogHi: e.target.value })}
                placeholder="इस ग्रन्थ के महत्व, अध्ययन विधि एवं ऐतिहासिक प्रसंगों पर लेख लिखें..."
                className="w-full p-2.5 rounded-xl bg-surface-sunk border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari leading-relaxed"
              />
            </div>

            <div className="p-4 rounded-xl bg-surface-sunk/70 border border-line space-y-2">
              <label className="block text-xs font-bold text-amber-700">
                {isEn
                  ? "Book Review / Little Blog (English)"
                  : "पुस्तक समीक्षा ब्लॉग [English]"}
              </label>
              <textarea
                rows={4}
                value={form.bookBlogEn}
                onChange={(e) => setForm({ ...form, bookBlogEn: e.target.value })}
                placeholder="Write a concise spiritual overview or guide for English readers..."
                className="w-full p-2.5 rounded-xl bg-surface-sunk border border-line text-xs text-ink focus:border-gold-400 focus:outline-none leading-relaxed"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm flex items-center gap-1.5 hover:scale-105 transition-transform disabled:opacity-50 disabled:pointer-events-none"
            >
              <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
              <span>
                {isSaving
                  ? isEn
                    ? "Saving to Database..."
                    : "डेटाबेस में सहेजा जा रहा है..."
                  : editingId
                  ? isEn
                    ? "Update Book"
                    : "पुस्तक अपडेट करें"
                  : isEn
                  ? "Save Book"
                  : "पुस्तक सेव करें"}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setEditingId(null);
                setShowAddForm(false);
              }}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-xs text-ink/70 hover:bg-white/5 disabled:opacity-50"
            >
              {isEn ? "Cancel" : "रद्द करें"}
            </button>
          </div>
        </form>
      )}

      {/* Books Table */}
      <div className="spiritual-glass-card rounded-2xl overflow-hidden border border-line shadow-xl">
        <div className="p-4 bg-surface-2/80 border-b border-line flex items-center justify-between">
          <div className="text-xs text-gold-700 font-bold">
            📚 {isEn ? "Total PDF Books:" : "कुल सूचीबद्ध पुस्तकें:"} {books.length}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-surface-sunk border-b border-line text-gold-700 uppercase tracking-wider font-semibold">
              <tr>
                <th className="p-3.5">{isEn ? "Book Title" : "पुस्तक शीर्षक"}</th>
                <th className="p-3.5">{isEn ? "Category" : "श्रेणी"}</th>
                <th className="p-3.5">{isEn ? "Author" : "लेखक"}</th>
                <th className="p-3.5">{isEn ? "Pages" : "पृष्ठ"}</th>
                <th className="p-3.5 text-right">{isEn ? "Actions" : "कार्य"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {books.map((book) => {
                const isHighlighted = highlightedId === book.id;
                return (
                  <tr
                    key={book.id}
                    className={`transition-colors ${
                      isHighlighted
                        ? "bg-amber-500/20 ring-1 ring-gold-400"
                        : "hover:bg-gold-500/5"
                    }`}
                  >
                    <td className="p-3.5 font-bold text-ink max-w-sm">
                      {isEn ? book.titleEn || book.titleHi : book.titleHi}
                      {book.bookBlogHi && (
                        <span className="ml-2 text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-700">
                          {isEn ? "Has Blog" : "समीक्षा उपलब्ध"}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-gold-500/15 text-gold-700 text-[10px] uppercase font-bold">
                        {book.category.replace("_", " ")}
                      </span>
                    </td>
                    <td className="p-3.5 text-ink/70">{book.authorHi || book.authorEn}</td>
                    <td className="p-3.5 font-mono text-gold-700">{book.pages}</td>
                    <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleEdit(book)}
                        className="p-1.5 rounded-lg border border-line text-gold-700 hover:bg-gold-500/20 hover:scale-105 transition-all shadow-sm"
                        title={isEn ? "Edit Book" : "पुस्तक संपादित करें"}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteCandidate(book)}
                        className="p-1.5 rounded-lg border border-red-500/30 text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all shadow-sm"
                        title={isEn ? "Delete Book" : "पुस्तक हटाएं"}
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
