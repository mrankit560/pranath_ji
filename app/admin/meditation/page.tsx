"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { store } from "@/lib/data/store";
import { Article, ChitwaniBook, ChitwaniVideo } from "@/lib/data/types";
import { useI18n } from "@/lib/i18n/context";
import { extractYouTubeId } from "@/lib/utils/youtube";
import {
  Plus,
  Trash2,
  Edit3,
  BookOpen,
  Play,
  FileText,
  Save,
  X,
  CheckCircle,
  ExternalLink,
} from "lucide-react";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import { PdfUploadField } from "@/components/admin/PdfUploadField";
import { RichTextEditor } from "@/components/admin/RichTextEditor";

const emptyArticleForm = () => ({
  titleHi: "",
  titleEn: "",
  summaryHi: "",
  summaryEn: "",
  contentHi: "",
  contentEn: "",
  featuredImage: "/assets/paramdham-mandala.png",
  author: "साधना पीठ, साढौली धाम",
  readTime: "7 min read",
});

const emptyBookForm = () => ({
  titleHi: "",
  titleEn: "",
  descriptionHi: "",
  descriptionEn: "",
  author: "श्री निजानंद आश्रम, साढौली धाम",
  coverUrl: "/assets/paramdham-mandala.png",
  pdfUrl: "/assets/chitwani-guide.pdf",
  pages: 120,
});

const emptyVideoForm = () => ({
  titleHi: "",
  titleEn: "",
  youtubeId: "",
  speaker: "पूज्य संत वृंद",
  duration: "25:00",
  descriptionHi: "",
  descriptionEn: "",
});

export default function AdminMeditationPage() {
  const { language } = useI18n();
  const isEn = language === "en";

  const [activeTab, setActiveTab] = useState<"articles" | "books" | "videos">("articles");
  const [articleLangTab, setArticleLangTab] = useState<"hi" | "en">("hi");
  const [articles, setArticles] = useState<Article[]>(() => store.getChitwaniArticles());
  const [books, setBooks] = useState<ChitwaniBook[]>(() => store.getChitwaniBooks());
  const [videos, setVideos] = useState<ChitwaniVideo[]>(() => store.getChitwaniVideos());

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteCandidate, setDeleteCandidate] = useState<{
    type: "article" | "book" | "video";
    item: Article | ChitwaniBook | ChitwaniVideo;
  } | null>(null);

  const [articleForm, setArticleForm] = useState(emptyArticleForm);
  const [bookForm, setBookForm] = useState(emptyBookForm);
  const [videoForm, setVideoForm] = useState(emptyVideoForm);

  useEffect(() => {
    setArticles(store.getChitwaniArticles());
    setBooks(store.getChitwaniBooks());
    setVideos(store.getChitwaniVideos());
    const unsub = store.subscribe(() => {
      setArticles(store.getChitwaniArticles());
      setBooks(store.getChitwaniBooks());
      setVideos(store.getChitwaniVideos());
    });
    return () => unsub();
  }, []);

  const showToast = (text: string, isError = false) => {
    setToast({ text, isError });
    setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const resetForms = () => {
    setEditingId(null);
    setArticleLangTab("hi");
    setArticleForm(emptyArticleForm());
    setBookForm(emptyBookForm());
    setVideoForm(emptyVideoForm());
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!articleForm.contentHi.trim()) {
      showToast(
        isEn
          ? "Please write Hindi article content."
          : "कृपया हिन्दी लेख सामग्री दर्ज करें।",
        true
      );
      return;
    }

    setIsSaving(true);
    const plainHi = articleForm.contentHi.replace(/<[^>]+>/g, "").trim();
    const plainEn = articleForm.contentEn.replace(/<[^>]+>/g, "").trim();
    const autoSummaryHi =
      articleForm.summaryHi.trim() || (plainHi ? `${plainHi.slice(0, 150)}...` : "");
    const autoSummaryEn =
      articleForm.summaryEn.trim() || (plainEn ? `${plainEn.slice(0, 150)}...` : "");

    if (editingId) {
      store.updateArticle(editingId, {
        titleHi: articleForm.titleHi,
        titleEn: articleForm.titleEn,
        summaryHi: autoSummaryHi,
        summaryEn: autoSummaryEn,
        contentHi: articleForm.contentHi,
        contentEn: articleForm.contentEn,
        featuredImage: articleForm.featuredImage,
        author: articleForm.author,
        readTime: articleForm.readTime,
      });
    } else {
      store.addArticle({
        titleHi: articleForm.titleHi,
        titleEn: articleForm.titleEn,
        summaryHi: autoSummaryHi,
        summaryEn: autoSummaryEn,
        contentHi: articleForm.contentHi,
        contentEn: articleForm.contentEn,
        slug: `chitwani-${Date.now()}`,
        featuredImage: articleForm.featuredImage,
        author: articleForm.author,
        category: "chitwani",
        tags: ["चितवनी", "ध्यान", "साधना"],
        readTime: articleForm.readTime,
        status: "published",
      });
    }

    const ok = await store.saveToStorage("prannath_articles_v2", store.getArticles());
    setArticles(store.getChitwaniArticles());
    setIsSaving(false);

    if (!ok) {
      showToast(
        isEn
          ? "⚠️ Server database save failed!"
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!",
        true
      );
      return;
    }

    showToast(
      editingId
        ? isEn
          ? "✓ Chitwani Article updated and saved to server database!"
          : "✓ चितवनी लेख सर्वर डेटाबेस में अपडेट हो गया!"
        : isEn
        ? "✓ New Chitwani Article added and saved to server database!"
        : "✓ नया चितवनी लेख सर्वर डेटाबेस में जुड़ गया!"
    );
    resetForms();
    setShowAddForm(false);
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const payload = {
      titleHi: bookForm.titleHi,
      titleEn: bookForm.titleEn,
      descriptionHi: bookForm.descriptionHi,
      descriptionEn: bookForm.descriptionEn,
      author: bookForm.author,
      coverUrl: bookForm.coverUrl,
      pdfUrl: bookForm.pdfUrl,
      pages: Number(bookForm.pages) || 1,
    };

    if (editingId) {
      store.updateChitwaniBook(editingId, payload);
    } else {
      store.addChitwaniBook(payload);
    }

    const ok = await store.saveToStorage(
      "prannath_chitwani_books_v2",
      store.getChitwaniBooks()
    );
    setBooks(store.getChitwaniBooks());
    setIsSaving(false);

    if (!ok) {
      showToast(
        isEn
          ? "⚠️ Server database save failed!"
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!",
        true
      );
      return;
    }

    showToast(
      editingId
        ? isEn
          ? "✓ Chitwani Book updated and saved to server database!"
          : "✓ चितवनी पुस्तक सर्वर डेटाबेस में अपडेट हो गई!"
        : isEn
        ? "✓ New Chitwani Book added and saved to server database!"
        : "✓ नई चितवनी पुस्तक सर्वर डेटाबेस में जुड़ गई!"
    );
    resetForms();
    setShowAddForm(false);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const parsedYoutubeId = extractYouTubeId(videoForm.youtubeId);
    const payload = {
      titleHi: videoForm.titleHi,
      titleEn: videoForm.titleEn,
      youtubeId: parsedYoutubeId,
      speaker: videoForm.speaker,
      duration: videoForm.duration,
      descriptionHi: videoForm.descriptionHi,
      descriptionEn: videoForm.descriptionEn,
    };

    if (editingId) {
      store.updateChitwaniVideo(editingId, payload);
    } else {
      store.addChitwaniVideo(payload);
    }

    const ok = await store.saveToStorage(
      "prannath_chitwani_videos_v2",
      store.getChitwaniVideos()
    );
    setVideos(store.getChitwaniVideos());
    setIsSaving(false);

    if (!ok) {
      showToast(
        isEn
          ? "⚠️ Server database save failed!"
          : "⚠️ सर्वर डेटाबेस में सेव नहीं हो सका!",
        true
      );
      return;
    }

    showToast(
      editingId
        ? isEn
          ? "✓ Chitwani Video updated and saved to server database!"
          : "✓ चितवनी वीडियो सर्वर डेटाबेस में अपडेट हो गया!"
        : isEn
        ? "✓ New Chitwani Video added and saved to server database!"
        : "✓ नया चितवनी वीडियो सर्वर डेटाबेस में जुड़ गया!"
    );
    resetForms();
    setShowAddForm(false);
  };

  const confirmDelete = async () => {
    if (!deleteCandidate) return;
    setIsSaving(true);
    let ok = false;
    if (deleteCandidate.type === "article") {
      store.deleteArticle(deleteCandidate.item.id);
      ok = await store.saveToStorage("prannath_articles_v2", store.getArticles());
      setArticles(store.getChitwaniArticles());
    } else if (deleteCandidate.type === "book") {
      store.deleteChitwaniBook(deleteCandidate.item.id);
      ok = await store.saveToStorage(
        "prannath_chitwani_books_v2",
        store.getChitwaniBooks()
      );
      setBooks(store.getChitwaniBooks());
    } else if (deleteCandidate.type === "video") {
      store.deleteChitwaniVideo(deleteCandidate.item.id);
      ok = await store.saveToStorage(
        "prannath_chitwani_videos_v2",
        store.getChitwaniVideos()
      );
      setVideos(store.getChitwaniVideos());
    }
    setIsSaving(false);
    setDeleteCandidate(null);
    showToast(
      ok
        ? isEn
          ? "✓ Item removed from server database."
          : "✓ सामग्री सर्वर डेटाबेस से हटा दी गई।"
        : isEn
        ? "⚠️ Failed to delete item from server database."
        : "⚠️ सर्वर डेटाबेस से हटाने में त्रुटि!",
      !ok
    );
  };

  const handleEditArticle = (art: Article) => {
    setEditingId(art.id);
    setArticleLangTab("hi");
    setArticleForm({
      titleHi: art.titleHi || "",
      titleEn: art.titleEn || "",
      summaryHi: art.summaryHi || "",
      summaryEn: art.summaryEn || "",
      contentHi: art.contentHi || "",
      contentEn: art.contentEn || "",
      featuredImage: art.featuredImage || "/assets/paramdham-mandala.png",
      author: art.author || "साधना पीठ, साढौली धाम",
      readTime: art.readTime || "7 min read",
    });
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEditBook = (book: ChitwaniBook) => {
    setEditingId(book.id);
    setBookForm({
      titleHi: book.titleHi || "",
      titleEn: book.titleEn || "",
      descriptionHi: book.descriptionHi || "",
      descriptionEn: book.descriptionEn || "",
      author: book.author || "श्री निजानंद आश्रम, साढौली धाम",
      coverUrl: book.coverUrl || "/assets/paramdham-mandala.png",
      pdfUrl: book.pdfUrl || "/assets/chitwani-guide.pdf",
      pages: book.pages || 120,
    });
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEditVideo = (video: ChitwaniVideo) => {
    setEditingId(video.id);
    setVideoForm({
      titleHi: video.titleHi || "",
      titleEn: video.titleEn || "",
      youtubeId: video.youtubeId || "",
      speaker: video.speaker || "पूज्य संत वृंद",
      duration: video.duration || "25:00",
      descriptionHi: video.descriptionHi || "",
      descriptionEn: video.descriptionEn || "",
    });
    setShowAddForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Toast Notification Alert */}
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 flex items-center gap-3 p-4 rounded-2xl border-2 shadow-2xl animate-bounce-short ${
            toast.isError
              ? "bg-gradient-to-r from-red-100 to-surface-2 border-red-400"
              : "bg-gradient-to-r from-emerald-100 to-surface-2 border-emerald-400"
          }`}
        >
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center border ${
              toast.isError
                ? "bg-red-500/20 text-red-700 border-red-400"
                : "bg-emerald-500/20 text-emerald-700 border-emerald-400"
            }`}
          >
            <CheckCircle
              className={`w-5 h-5 ${
                toast.isError ? "text-red-700" : "text-emerald-700"
              }`}
            />
          </div>
          <div>
            <div
              className={`text-xs font-bold ${
                toast.isError ? "text-red-700" : "text-emerald-700"
              }`}
            >
              {toast.isError
                ? isEn
                  ? "Error"
                  : "त्रुटि"
                : isEn
                ? "Database Updated"
                : "डेटाबेस अपडेट"}
            </div>
            <div className="text-xs text-ink font-medium">{toast.text}</div>
          </div>
          <button
            onClick={() => setToast(null)}
            className={`p-1 rounded-lg hover:bg-white/10 ml-2 ${
              toast.isError ? "text-red-700" : "text-emerald-700"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {deleteCandidate && (
        <div className="fixed inset-0 z-50 bg-scrim/55 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="spiritual-glass-card rounded-3xl max-w-md w-full p-6 border-2 border-red-500/50 shadow-2xl bg-surface-2 text-center space-y-5">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-700 flex items-center justify-center mx-auto border border-red-500/40">
              <Trash2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-ink mb-1">
                {isEn ? "Delete Item?" : "सामग्री हटाएं?"}
              </h3>
              <p className="text-xs text-ink/70 leading-relaxed">
                {isEn
                  ? "Are you sure you want to permanently delete this item from the database?"
                  : "क्या आप वाकई इसे डेटाबेस से हटाना चाहते हैं?"}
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

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-line">
        <div>
          <h1 className="text-2xl font-bold text-gold-gradient font-spiritual-heading">
            {isEn ? "Meditation CMS (Chitwani)" : "ध्यान साधना प्रबंधन (चितवनी)"}
          </h1>
          <p className="text-xs text-ink/60 mt-1">
            {isEn
              ? "Manage Chitwani Articles (how-to blogs), Chitwani Books (PDFs), and Chitwani Video Guides"
              : "चितवनी लेख (विधि ब्लॉग), चितवनी ग्रन्थ (PDFs) एवं वीडियो मार्गदर्शिका का संपूर्ण प्रबंधन"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/meditation"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-card border border-line text-gold-700 text-xs font-semibold hover:bg-gold-500/10 flex items-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{isEn ? "View Meditation on Site ↗" : "ध्यान साधना देखें ↗"}</span>
          </Link>

          <button
            onClick={() => {
              if (showAddForm) {
                setShowAddForm(false);
                resetForms();
              } else {
                resetForms();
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
                ? "Add New Item"
                : "नई सामग्री जोड़ें"}
            </span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-line pb-3">
        <button
          onClick={() => {
            setActiveTab("articles");
            setShowAddForm(false);
            resetForms();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            activeTab === "articles"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card text-ink/70 hover:text-gold-700"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>{isEn ? "1. Chitwani Articles" : "१. चितवनी विधि लेख"}</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("books");
            setShowAddForm(false);
            resetForms();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            activeTab === "books"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card text-ink/70 hover:text-gold-700"
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>{isEn ? "2. Chitwani Books (PDF)" : "२. चितवनी ग्रन्थ (PDF)"}</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("videos");
            setShowAddForm(false);
            resetForms();
          }}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
            activeTab === "videos"
              ? "bg-gold-gradient text-on-gold shadow-gold-sm"
              : "bg-card text-ink/70 hover:text-gold-700"
          }`}
        >
          <Play className="w-4 h-4" />
          <span>{isEn ? "3. Video Guides" : "३. वीडियो मार्गदर्शिका"}</span>
        </button>
      </div>

      {/* Tab 1: Articles Form */}
      {showAddForm && activeTab === "articles" && (
        <form
          onSubmit={handleSaveArticle}
          className="spiritual-glass-card rounded-2xl p-6 border-2 border-gold-400/50 space-y-4 animate-fade-in shadow-2xl bg-surface-2/80"
        >
          <h2 className="text-sm font-bold text-gold-700 uppercase tracking-wider">
            {editingId
              ? isEn
                ? "Edit Chitwani Article"
                : "चितवनी लेख संपादित करें"
              : isEn
              ? "Chitwani Article Details"
              : "चितवनी लेख विवरण"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Title (Hindi) *" : "शीर्षक (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={articleForm.titleHi}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, titleHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Title (English)" : "शीर्षक (अंग्रेज़ी)"}
              </label>
              <input
                type="text"
                value={articleForm.titleEn}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, titleEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Author / Peeth" : "लेखक / साधना पीठ"}
              </label>
              <input
                type="text"
                value={articleForm.author}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, author: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Read Time" : "पढ़ने का समय"}
              </label>
              <input
                type="text"
                value={articleForm.readTime}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, readTime: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface-sunk/70 border border-line">
            <ImageUploadField
              label={isEn ? "Featured Image" : "मुख्य चित्र"}
              value={articleForm.featuredImage}
              onChange={(url) =>
                setArticleForm({ ...articleForm, featuredImage: url })
              }
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Card Summary (Hindi)" : "संक्षिप्त सारांश (हिन्दी)"}
              </label>
              <textarea
                rows={2}
                value={articleForm.summaryHi}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, summaryHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Card Summary (English)" : "संक्षिप्त सारांश (English)"}
              </label>
              <textarea
                rows={2}
                value={articleForm.summaryEn}
                onChange={(e) =>
                  setArticleForm({ ...articleForm, summaryEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Language Toggle for Rich Text Content */}
          <div className="space-y-2">
            <div className="inline-flex p-1 rounded-xl bg-surface-sunk border border-line gap-1">
              <button
                type="button"
                onClick={() => setArticleLangTab("hi")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  articleLangTab === "hi"
                    ? "bg-gold-gradient text-on-gold shadow-gold-sm"
                    : "text-ink/70 hover:text-gold-700"
                }`}
              >
                हिन्दी सामग्री *
              </button>
              <button
                type="button"
                onClick={() => setArticleLangTab("en")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  articleLangTab === "en"
                    ? "bg-gold-gradient text-on-gold shadow-gold-sm"
                    : "text-ink/70 hover:text-gold-700"
                }`}
              >
                English Content
              </button>
            </div>

            {articleLangTab === "hi" ? (
              <RichTextEditor
                value={articleForm.contentHi}
                onChange={(html) =>
                  setArticleForm({ ...articleForm, contentHi: html })
                }
                placeholder="यहाँ विस्तृत ध्यान विधि या चितवनी लेख लिखें..."
                minHeight="300px"
              />
            ) : (
              <RichTextEditor
                value={articleForm.contentEn}
                onChange={(html) =>
                  setArticleForm({ ...articleForm, contentEn: html })
                }
                placeholder="Write the English Chitwani meditation guide..."
                minHeight="300px"
              />
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm flex items-center gap-1.5 hover:scale-105 transition-transform disabled:opacity-50"
            >
              <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
              <span>
                {isSaving
                  ? isEn
                    ? "Saving..."
                    : "सेव हो रहा है..."
                  : editingId
                  ? isEn
                    ? "Update Article"
                    : "लेख अपडेट करें"
                  : isEn
                  ? "Save Article"
                  : "लेख सेव करें"}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setShowAddForm(false);
                resetForms();
              }}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-xs text-ink/70"
            >
              {isEn ? "Cancel" : "रद्द करें"}
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Books Form */}
      {showAddForm && activeTab === "books" && (
        <form
          onSubmit={handleSaveBook}
          className="spiritual-glass-card rounded-2xl p-6 border-2 border-gold-400/50 space-y-4 animate-fade-in shadow-2xl bg-surface-2/80"
        >
          <h2 className="text-sm font-bold text-gold-700 uppercase tracking-wider">
            {editingId
              ? isEn
                ? "Edit Chitwani Book"
                : "चितवनी ग्रन्थ संपादित करें"
              : isEn
              ? "Chitwani Book Details"
              : "चितवनी ग्रन्थ विवरण"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Book Title (Hindi) *" : "ग्रन्थ नाम (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={bookForm.titleHi}
                onChange={(e) =>
                  setBookForm({ ...bookForm, titleHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Book Title (English)" : "ग्रन्थ नाम (अंग्रेज़ी)"}
              </label>
              <input
                type="text"
                value={bookForm.titleEn}
                onChange={(e) =>
                  setBookForm({ ...bookForm, titleEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Author / Publisher" : "लेखक / प्रकाशक"}
              </label>
              <input
                type="text"
                value={bookForm.author}
                onChange={(e) =>
                  setBookForm({ ...bookForm, author: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Pages" : "पृष्ठ संख्या"}
              </label>
              <input
                type="number"
                min={1}
                value={bookForm.pages}
                onChange={(e) =>
                  setBookForm({ ...bookForm, pages: Number(e.target.value) })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Description (Hindi)" : "संक्षिप्त परिचय (हिन्दी)"}
              </label>
              <textarea
                rows={2}
                value={bookForm.descriptionHi}
                onChange={(e) =>
                  setBookForm({ ...bookForm, descriptionHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Description (English)" : "संक्षिप्त परिचय (English)"}
              </label>
              <textarea
                rows={2}
                value={bookForm.descriptionEn}
                onChange={(e) =>
                  setBookForm({ ...bookForm, descriptionEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface-sunk/70 border border-line space-y-4">
            <ImageUploadField
              label={isEn ? "Cover Photo *" : "कवर फोटो *"}
              value={bookForm.coverUrl}
              onChange={(url) => setBookForm({ ...bookForm, coverUrl: url })}
            />
            <PdfUploadField
              label={isEn ? "PDF Document Link *" : "PDF दस्तावेज़ लिंक *"}
              value={bookForm.pdfUrl}
              onChange={(url) => setBookForm({ ...bookForm, pdfUrl: url })}
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm flex items-center gap-1.5 hover:scale-105 transition-transform disabled:opacity-50"
            >
              <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
              <span>
                {isSaving
                  ? isEn
                    ? "Saving..."
                    : "सेव हो रहा है..."
                  : editingId
                  ? isEn
                    ? "Update Book"
                    : "ग्रन्थ अपडेट करें"
                  : isEn
                  ? "Save Book"
                  : "ग्रन्थ सेव करें"}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setShowAddForm(false);
                resetForms();
              }}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-xs text-ink/70"
            >
              {isEn ? "Cancel" : "रद्द करें"}
            </button>
          </div>
        </form>
      )}

      {/* Tab 3: Videos Form */}
      {showAddForm && activeTab === "videos" && (
        <form
          onSubmit={handleSaveVideo}
          className="spiritual-glass-card rounded-2xl p-6 border-2 border-gold-400/50 space-y-4 animate-fade-in shadow-2xl bg-surface-2/80"
        >
          <h2 className="text-sm font-bold text-gold-700 uppercase tracking-wider">
            {editingId
              ? isEn
                ? "Edit Chitwani Video Guide"
                : "चितवनी वीडियो संपादित करें"
              : isEn
              ? "Chitwani Video Guide Details"
              : "चितवनी वीडियो विवरण"}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Video Title (Hindi) *" : "वीडियो शीर्षक (हिन्दी) *"}
              </label>
              <input
                type="text"
                required
                value={videoForm.titleHi}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, titleHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Video Title (English)" : "वीडियो शीर्षक (English)"}
              </label>
              <input
                type="text"
                value={videoForm.titleEn}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, titleEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn
                  ? "YouTube URL or Video ID *"
                  : "यूट्यूब लिंक या Video ID *"}
              </label>
              <input
                type="text"
                required
                value={videoForm.youtubeId}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, youtubeId: e.target.value })
                }
                placeholder="https://youtube.com/watch?v=... or ID"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Speaker / Sant" : "वक्ता / संत"}
              </label>
              <input
                type="text"
                value={videoForm.speaker}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, speaker: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Duration" : "अवधि"}
              </label>
              <input
                type="text"
                value={videoForm.duration}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, duration: e.target.value })
                }
                placeholder="25:00"
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Description (Hindi)" : "विवरण (हिन्दी)"}
              </label>
              <textarea
                rows={2}
                value={videoForm.descriptionHi}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, descriptionHi: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari resize-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gold-700 mb-1">
                {isEn ? "Description (English)" : "विवरण (English)"}
              </label>
              <textarea
                rows={2}
                value={videoForm.descriptionEn}
                onChange={(e) =>
                  setVideoForm({ ...videoForm, descriptionEn: e.target.value })
                }
                className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none resize-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm flex items-center gap-1.5 hover:scale-105 transition-transform disabled:opacity-50"
            >
              <Save className={`w-4 h-4 ${isSaving ? "animate-spin" : ""}`} />
              <span>
                {isSaving
                  ? isEn
                    ? "Saving..."
                    : "सेव हो रहा है..."
                  : editingId
                  ? isEn
                    ? "Update Video"
                    : "वीडियो अपडेट करें"
                  : isEn
                  ? "Save Video"
                  : "वीडियो सेव करें"}
              </span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                setShowAddForm(false);
                resetForms();
              }}
              className="px-4 py-2.5 rounded-xl bg-card border border-line text-xs text-ink/70"
            >
              {isEn ? "Cancel" : "रद्द करें"}
            </button>
          </div>
        </form>
      )}

      {/* Tab Lists */}
      <div className="spiritual-glass-card rounded-2xl overflow-hidden border border-line shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-ink">
            <thead className="bg-surface-sunk border-b border-line text-gold-700 uppercase tracking-wider font-semibold">
              <tr>
                <th className="p-3.5">{isEn ? "Title" : "शीर्षक"}</th>
                <th className="p-3.5">{isEn ? "Author / Speaker" : "लेखक / वक्ता"}</th>
                <th className="p-3.5 text-right">{isEn ? "Actions" : "कार्य"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold-500/10">
              {activeTab === "articles" &&
                articles.map((a) => (
                  <tr key={a.id} className="hover:bg-gold-500/5 transition-colors">
                    <td className="p-3.5 font-bold text-ink">
                      {isEn ? a.titleEn || a.titleHi : a.titleHi}
                    </td>
                    <td className="p-3.5 text-ink/70">{a.author}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditArticle(a)}
                          className="p-1.5 rounded-lg border border-line text-gold-700 hover:bg-gold-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Edit" : "संपादित करें"}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate({ type: "article", item: a })}
                          className="p-1.5 rounded-lg border border-red-500/30 text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Delete" : "हटाएं"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

              {activeTab === "books" &&
                books.map((b) => (
                  <tr key={b.id} className="hover:bg-gold-500/5 transition-colors">
                    <td className="p-3.5 font-bold text-ink">
                      {isEn ? b.titleEn || b.titleHi : b.titleHi}
                    </td>
                    <td className="p-3.5 text-ink/70">{b.author}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditBook(b)}
                          className="p-1.5 rounded-lg border border-line text-gold-700 hover:bg-gold-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Edit" : "संपादित करें"}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate({ type: "book", item: b })}
                          className="p-1.5 rounded-lg border border-red-500/30 text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Delete" : "हटाएं"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

              {activeTab === "videos" &&
                videos.map((v) => (
                  <tr key={v.id} className="hover:bg-gold-500/5 transition-colors">
                    <td className="p-3.5 font-bold text-ink">
                      {isEn ? v.titleEn || v.titleHi : v.titleHi}
                    </td>
                    <td className="p-3.5 text-ink/70">{v.speaker}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditVideo(v)}
                          className="p-1.5 rounded-lg border border-line text-gold-700 hover:bg-gold-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Edit" : "संपादित करें"}
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteCandidate({ type: "video", item: v })}
                          className="p-1.5 rounded-lg border border-red-500/30 text-red-700 hover:bg-red-500/20 hover:scale-105 transition-all shadow-sm"
                          title={isEn ? "Delete" : "हटाएं"}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
