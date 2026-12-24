"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Minus,
  Link as LinkIcon,
  Image as ImageIcon,
  Undo2,
  Redo2,
  Code,
  Maximize2,
  Minimize2,
  Eraser,
  Upload,
  X,
  Palette,
  Highlighter,
} from "lucide-react";
import { useI18n } from "@/lib/i18n/context";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

function escapeHtmlAttr(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(javascript|vbscript|data):/i.test(trimmed)) return null;
  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    /^(https?:\/\/|mailto:|tel:)/i.test(trimmed)
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = "Write your spiritual article here...",
  minHeight = "360px",
}) => {
  const { language } = useI18n();
  const isEn = language === "en";

  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const [isSourceMode, setIsSourceMode] = useState(false);
  const [sourceCode, setSourceCode] = useState(value || "");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Dropdown state (click-based so touch & mouse work without hover gaps)
  const [openMenu, setOpenMenu] = useState<"textColor" | "highlight" | null>(null);

  // Live toolbar state reflecting cursor position
  const [currentBlock, setCurrentBlock] = useState<"p" | "h1" | "h2" | "h3">("p");
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
    blockquote: false,
    insertUnorderedList: false,
    insertOrderedList: false,
    justifyLeft: false,
    justifyCenter: false,
    justifyRight: false,
    justifyFull: false,
  });

  // Link dialog state
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkText, setLinkText] = useState("");
  const [linkOpenNewTab, setLinkOpenNewTab] = useState(true);
  const [linkError, setLinkError] = useState<string | null>(null);

  // Image dialog state
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageCaption, setImageCaption] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Saved range for modal insertions
  const savedSelection = useRef<Range | null>(null);

  const refreshToolbarState = useCallback(() => {
    if (isSourceMode || typeof document === "undefined") return;
    const editor = editorRef.current;
    const sel = window.getSelection();
    if (!editor || !sel || sel.rangeCount === 0) return;
    if (!editor.contains(sel.anchorNode)) return;

    try {
      const rawBlock = (document.queryCommandValue("formatBlock") || "p")
        .toLowerCase()
        .replace(/[<>]/g, "");
      if (rawBlock === "h1" || rawBlock === "h2" || rawBlock === "h3") {
        setCurrentBlock(rawBlock);
      } else {
        setCurrentBlock("p");
      }

      setActiveFormats({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strikeThrough: document.queryCommandState("strikeThrough"),
        blockquote: rawBlock === "blockquote",
        insertUnorderedList: document.queryCommandState("insertUnorderedList"),
        insertOrderedList: document.queryCommandState("insertOrderedList"),
        justifyLeft: document.queryCommandState("justifyLeft"),
        justifyCenter: document.queryCommandState("justifyCenter"),
        justifyRight: document.queryCommandState("justifyRight"),
        justifyFull: document.queryCommandState("justifyFull"),
      });
    } catch {
      // Ignore browser command-state exceptions on detached selections
    }
  }, [isSourceMode]);

  // Sync external value with editor content
  useEffect(() => {
    if (editorRef.current && !isSourceMode) {
      if (editorRef.current.innerHTML !== (value || "")) {
        editorRef.current.innerHTML = value || "";
      }
    }
    setSourceCode(value || "");
  }, [value, isSourceMode]);

  // Close color dropdowns on outside click or Escape
  useEffect(() => {
    const handleDocMouseDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleSelectionChange = () => refreshToolbarState();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", handleDocMouseDown);
    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleDocMouseDown);
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [refreshToolbarState]);

  const handleContentChange = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      const cleaned = html === "<br>" || html === "<p><br></p>" ? "" : html;
      onChange(cleaned);
      setSourceCode(cleaned);
      refreshToolbarState();
    }
  };

  // Execute standard formatting commands while keeping focus/selection intact
  const executeCommand = (command: string, arg: string | undefined = undefined) => {
    if (isSourceMode || !editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, arg);
    handleContentChange();
  };

  const toggleBlockquote = () => {
    if (isSourceMode || !editorRef.current) return;
    editorRef.current.focus();
    const rawBlock = (document.queryCommandValue("formatBlock") || "")
      .toLowerCase()
      .replace(/[<>]/g, "");
    document.execCommand("formatBlock", false, rawBlock === "blockquote" ? "<p>" : "<blockquote>");
    handleContentChange();
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    const editor = editorRef.current;
    if (sel && sel.rangeCount > 0 && editor && editor.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      savedSelection.current = sel.getRangeAt(0).cloneRange();
    } else {
      savedSelection.current = null;
    }
  };

  const restoreSelectionOrEnd = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const sel = window.getSelection();
    if (!sel) return;
    sel.removeAllRanges();
    if (savedSelection.current && editor.contains(savedSelection.current.commonAncestorContainer)) {
      sel.addRange(savedSelection.current);
    } else {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      sel.addRange(range);
    }
  };

  // Open Link Dialog
  const openLinkDialog = () => {
    if (isSourceMode) return;
    saveSelection();
    const sel = window.getSelection();
    const selected = sel ? sel.toString() : "";
    setLinkText(selected);
    setLinkUrl("");
    setLinkError(null);
    setOpenMenu(null);
    setShowLinkModal(true);
  };

  // Insert Link
  const handleInsertLink = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeSafeUrl(linkUrl);
    if (!safeUrl) {
      setLinkError(isEn ? "Please enter a valid http/https/relative URL." : "कृपया एक मान्य वेब लिंक (URL) दर्ज करें।");
      return;
    }

    restoreSelectionOrEnd();
    const isExternal = /^https?:\/\//i.test(safeUrl);
    const label = escapeHtmlAttr(linkText.trim() || safeUrl);
    const anchorHtml = `<a href="${escapeHtmlAttr(safeUrl)}"${
      linkOpenNewTab && isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""
    } class="text-gold-700 underline font-semibold hover:text-kumkum-dk">${label}</a>`;

    document.execCommand("insertHTML", false, anchorHtml);
    handleContentChange();
    setShowLinkModal(false);
  };

  // Open Image Dialog
  const openImageDialog = () => {
    if (isSourceMode) return;
    saveSelection();
    setImageUrl("");
    setImageCaption("");
    setUploadError(null);
    setOpenMenu(null);
    setShowImageModal(true);
  };

  // Upload image to Cloudflare R2 through /api/upload
  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError(isEn ? "Please select a valid image file." : "कृपया एक मान्य फोटो चुनें।");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setUploadError(isEn ? "File size must be under 10MB." : "फ़ाइल का आकार 10MB से कम होना चाहिए।");
      return;
    }

    setIsUploadingImage(true);
    setUploadError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.url) {
        setImageUrl(data.url);
      } else {
        setUploadError(data.error || (isEn ? "Upload failed. Please try again." : "अपलोड विफल रहा। पुनः प्रयास करें।"));
      }
    } catch {
      setUploadError(isEn ? "Network error while uploading." : "फोटो अपलोड में नेटवर्क त्रुटि।");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Insert Image into Editor Content
  const handleInsertImage = (e: React.FormEvent) => {
    e.preventDefault();
    const safeUrl = normalizeSafeUrl(imageUrl);
    if (!safeUrl) {
      setUploadError(isEn ? "Please select or paste a valid image URL." : "कृपया एक मान्य फोटो लिंक या फ़ाइल चुनें।");
      return;
    }

    restoreSelectionOrEnd();
    const safeCaption = imageCaption.trim() ? escapeHtmlAttr(imageCaption.trim()) : "";
    const figureHtml = `<figure class="my-6 text-center"><img src="${escapeHtmlAttr(safeUrl)}" alt="${
      safeCaption || "Article image"
    }" class="rounded-2xl max-w-full mx-auto shadow-lg border border-gold-400/30 object-contain max-h-[520px]" />${
      safeCaption ? `<figcaption class="text-xs text-ink/60 mt-2 italic">${safeCaption}</figcaption>` : ""
    }</figure><p><br></p>`;

    document.execCommand("insertHTML", false, figureHtml);
    handleContentChange();
    setShowImageModal(false);
  };

  // Handle Source Code Change
  const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setSourceCode(val);
    onChange(val);
  };

  const toggleSourceMode = () => {
    setOpenMenu(null);
    if (isSourceMode) {
      onChange(sourceCode);
      setIsSourceMode(false);
    } else {
      const latest = editorRef.current ? editorRef.current.innerHTML : sourceCode;
      setSourceCode(latest);
      setIsSourceMode(true);
    }
  };

  // Colors Palette
  const textColors = [
    { label: isEn ? "Default Ink" : "सामान्य रंग", color: "#2B2620" },
    { label: isEn ? "Gold" : "सुनहरा", color: "#876612" },
    { label: isEn ? "Deep Maroon" : "सिन्दूरी लाल", color: "#7E1319" },
    { label: isEn ? "Amber" : "केसरी", color: "#D97706" },
    { label: isEn ? "Emerald" : "हरा", color: "#059669" },
  ];

  const highlightColors = [
    { label: isEn ? "Remove Highlight" : "हाइलाइट हटाएं", color: "transparent" },
    { label: isEn ? "Soft Gold" : "हल्का सुनहरा", color: "#FEF3C7" },
    { label: isEn ? "Soft Rose" : "हल्का गुलाबी", color: "#FFE4E6" },
    { label: isEn ? "Soft Mint" : "हल्का हरा", color: "#D1FAE5" },
    { label: isEn ? "Soft Cream" : "क्रीम", color: "#FAF1DA" },
  ];

  const btnCls = (active = false) =>
    `p-1.5 rounded-lg transition-colors disabled:opacity-35 disabled:pointer-events-none ${
      active
        ? "bg-gold-500/25 text-kumkum-dk ring-1 ring-gold-400/60"
        : "text-ink/75 hover:bg-gold-500/15 hover:text-gold-800"
    }`;

  return (
    <div
      className={`rounded-2xl border border-gold-400/40 bg-surface shadow-md overflow-hidden transition-all ${
        isFullscreen ? "fixed inset-4 z-50 flex flex-col shadow-2xl bg-surface" : "relative"
      }`}
    >
      {/* Google Docs / WordPad Style Command Toolbar */}
      <div
        ref={toolbarRef}
        className="bg-surface-2/95 border-b border-line p-2 sm:p-2.5 flex flex-wrap items-center gap-1 sm:gap-1.5 backdrop-blur-md"
      >
        {/* Undo / Redo */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("undo")}
            className={btnCls()}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("redo")}
            className={btnCls()}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        {/* Headings Selector */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <select
            disabled={isSourceMode}
            value={currentBlock}
            onChange={(e) => {
              const val = e.target.value as "p" | "h1" | "h2" | "h3";
              setCurrentBlock(val);
              executeCommand("formatBlock", `<${val}>`);
            }}
            className="h-8 px-2 rounded-lg bg-field border border-line text-xs font-semibold text-ink focus:outline-none focus:border-gold-400 disabled:opacity-40"
            title="Paragraph / Headings"
          >
            <option value="p">{isEn ? "Paragraph" : "सामान्य पाठ्य"}</option>
            <option value="h1">{isEn ? "Heading 1 (Main)" : "शीर्षक १ (बड़ा)"}</option>
            <option value="h2">{isEn ? "Heading 2 (Section)" : "शीर्षक २ (मध्यम)"}</option>
            <option value="h3">{isEn ? "Heading 3 (Sub)" : "शीर्षक ३ (छोटा)"}</option>
          </select>
        </div>

        {/* Font Formatting */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("bold")}
            className={btnCls(activeFormats.bold)}
            title="Bold (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("italic")}
            className={btnCls(activeFormats.italic)}
            title="Italic (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("underline")}
            className={btnCls(activeFormats.underline)}
            title="Underline (Ctrl+U)"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("strikeThrough")}
            className={btnCls(activeFormats.strikeThrough)}
            title="Strikethrough"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
        </div>

        {/* Text Color Dropdown */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5 relative">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpenMenu(openMenu === "textColor" ? null : "textColor")}
            className={btnCls(openMenu === "textColor")}
            title="Text Color"
          >
            <Palette className="w-4 h-4 text-gold-700" />
          </button>
          {openMenu === "textColor" && !isSourceMode && (
            <div className="absolute top-full left-0 mt-1 flex flex-col bg-surface border border-line rounded-xl shadow-xl p-1.5 z-30 min-w-[140px]">
              <span className="text-[10px] font-bold text-ink/60 px-2 py-0.5 uppercase">Text Color</span>
              {textColors.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    executeCommand("foreColor", c.color);
                    setOpenMenu(null);
                  }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-gold-500/15 text-left"
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-line" style={{ backgroundColor: c.color }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Text Highlight Dropdown */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5 relative">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpenMenu(openMenu === "highlight" ? null : "highlight")}
            className={btnCls(openMenu === "highlight")}
            title="Highlight Background Color"
          >
            <Highlighter className="w-4 h-4 text-amber-600" />
          </button>
          {openMenu === "highlight" && !isSourceMode && (
            <div className="absolute top-full left-0 mt-1 flex flex-col bg-surface border border-line rounded-xl shadow-xl p-1.5 z-30 min-w-[145px]">
              <span className="text-[10px] font-bold text-ink/60 px-2 py-0.5 uppercase">Highlight</span>
              {highlightColors.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    executeCommand("hiliteColor", c.color);
                    setOpenMenu(null);
                  }}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs hover:bg-gold-500/15 text-left"
                >
                  <span className="w-3.5 h-3.5 rounded border border-line" style={{ backgroundColor: c.color }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Text Alignment */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("justifyLeft")}
            className={btnCls(activeFormats.justifyLeft)}
            title="Align Left"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("justifyCenter")}
            className={btnCls(activeFormats.justifyCenter)}
            title="Align Center"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("justifyRight")}
            className={btnCls(activeFormats.justifyRight)}
            title="Align Right"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("justifyFull")}
            className={btnCls(activeFormats.justifyFull)}
            title="Justify"
          >
            <AlignJustify className="w-4 h-4" />
          </button>
        </div>

        {/* Lists & Quote */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("insertUnorderedList")}
            className={btnCls(activeFormats.insertUnorderedList)}
            title="Bullet List"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("insertOrderedList")}
            className={btnCls(activeFormats.insertOrderedList)}
            title="Numbered List"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={toggleBlockquote}
            className={btnCls(activeFormats.blockquote)}
            title="Spiritual Quote / Blockquote (Toggle)"
          >
            <Quote className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => executeCommand("insertHorizontalRule")}
            className={btnCls()}
            title="Horizontal Divider"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Insert Link & Insert Image */}
        <div className="flex items-center border-r border-line pr-1.5 mr-0.5">
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={openLinkDialog}
            className={`${btnCls()} flex items-center gap-1`}
            title="Insert Hyperlink"
          >
            <LinkIcon className="w-4 h-4 text-gold-700" />
            <span className="text-[11px] font-semibold hidden sm:inline">{isEn ? "Link" : "लिंक"}</span>
          </button>
          <button
            type="button"
            disabled={isSourceMode}
            onMouseDown={(e) => e.preventDefault()}
            onClick={openImageDialog}
            className={`${btnCls()} flex items-center gap-1`}
            title="Insert Image (Upload or URL)"
          >
            <ImageIcon className="w-4 h-4 text-emerald-600" />
            <span className="text-[11px] font-semibold hidden sm:inline">{isEn ? "Photo" : "फोटो"}</span>
          </button>
        </div>

        {/* Clear Format */}
        <button
          type="button"
          disabled={isSourceMode}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            executeCommand("removeFormat");
            executeCommand("formatBlock", "<p>");
          }}
          className={btnCls()}
          title="Clear Formatting"
        >
          <Eraser className="w-4 h-4" />
        </button>

        {/* Mode & View Toggles (Right Aligned) */}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={toggleSourceMode}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              isSourceMode
                ? "bg-gold-gradient text-on-gold shadow-sm"
                : "text-ink/75 hover:bg-gold-500/15 hover:text-gold-800"
            }`}
            title="Toggle HTML Source Code View"
          >
            <Code className="w-3.5 h-3.5" />
            <span>{isSourceMode ? "Visual" : "HTML"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className={btnCls()}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Writing Mode"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Editor Body */}
      {isSourceMode ? (
        <textarea
          value={sourceCode}
          onChange={handleSourceChange}
          placeholder="Enter raw HTML code here..."
          className="w-full p-4 font-mono text-xs bg-surface-sunk text-ink focus:outline-none resize-y border-none flex-1"
          style={{ minHeight: isFullscreen ? "calc(100vh - 120px)" : minHeight }}
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          onInput={handleContentChange}
          onBlur={handleContentChange}
          onMouseUp={refreshToolbarState}
          onKeyUp={refreshToolbarState}
          className="rich-text-content rich-text-editor-body p-5 sm:p-6 text-sm sm:text-base text-ink focus:outline-none overflow-y-auto max-w-none flex-1"
          style={{ minHeight: isFullscreen ? "calc(100vh - 120px)" : minHeight }}
          data-placeholder={placeholder}
        />
      )}

      {/* Hyperlink Dialog Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-surface border-2 border-gold-400/50 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h4 className="text-sm font-bold text-gold-700 flex items-center gap-1.5">
                <LinkIcon className="w-4 h-4" />
                <span>{isEn ? "Insert / Edit Hyperlink" : "हाइपरलिंक जोड़ें"}</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="p-1 rounded-lg hover:bg-gold-500/15 text-ink/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {linkError && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-400 text-xs text-red-700">
                {linkError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-ink/80 mb-1">
                  {isEn ? "Link URL (Web Address) *" : "वेबसाइट लिंक (URL) *"}
                </label>
                <input
                  type="text"
                  value={linkUrl}
                  onChange={(e) => {
                    setLinkError(null);
                    setLinkUrl(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleInsertLink(e);
                    }
                  }}
                  placeholder="https://example.com or /library"
                  className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink/80 mb-1">
                  {isEn ? "Display Text" : "दिखाने योग्य टेक्स्ट"}
                </label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder={isEn ? "Click here to read more" : "अधिक जानकारी के लिए यहाँ क्लिक करें"}
                  className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-ink/80 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={linkOpenNewTab}
                  onChange={(e) => setLinkOpenNewTab(e.target.checked)}
                  className="rounded text-gold-600 focus:ring-gold-500"
                />
                <span>{isEn ? "Open link in a new browser tab" : "लिंक को नए टैब में खोलें"}</span>
              </label>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 rounded-xl bg-card border border-line text-xs text-ink/70"
              >
                {isEn ? "Cancel" : "रद्द करें"}
              </button>
              <button
                type="button"
                onClick={handleInsertLink}
                className="px-5 py-2 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm"
              >
                {isEn ? "Insert Link" : "लिंक जोड़ें"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Image Dialog Modal (Cloudflare R2 Upload or URL) */}
      {showImageModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg bg-surface border-2 border-gold-400/50 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h4 className="text-sm font-bold text-gold-700 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>{isEn ? "Insert Article Image" : "ब्लॉग में फोटो जोड़ें"}</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="p-1 rounded-lg hover:bg-gold-500/15 text-ink/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadError && (
              <div className="p-3 rounded-xl bg-red-500/15 border border-red-400 text-xs text-red-700">
                {uploadError}
              </div>
            )}

            <div className="space-y-3">
              {/* Upload to Cloudflare R2 Button */}
              <div className="p-4 rounded-xl border border-dashed border-gold-400/60 bg-surface-2 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploadingImage}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm hover:scale-105 transition-transform flex items-center gap-1.5 mx-auto disabled:opacity-50"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {isUploadingImage
                      ? isEn
                        ? "Uploading to Cloud..."
                        : "क्लाउड पर अपलोड हो रहा है..."
                      : isEn
                      ? "Choose Photo from Computer"
                      : "कंप्यूटर से फोटो चुनें"}
                  </span>
                </button>
                <p className="text-[11px] text-ink/60 mt-2">
                  {isEn
                    ? "Uploads directly to Cloudflare R2 storage (JPG, PNG, WebP)"
                    : "फोटो सीधे क्लाउड स्टोरेज (Cloudflare R2) में सुरक्षित होगी"}
                </p>
              </div>

              {/* Or Paste URL */}
              <div>
                <label className="block text-xs font-semibold text-ink/80 mb-1">
                  {isEn ? "Or Paste Image URL" : "अथवा फोटो का सीधा वेब लिंक डालें"}
                </label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => {
                    setUploadError(null);
                    setImageUrl(e.target.value);
                  }}
                  placeholder="https://example.com/photo.jpg"
                  className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none"
                />
              </div>

              {/* Preview if image URL exists */}
              {imageUrl && (
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-line bg-surface-sunk">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-contain" />
                </div>
              )}

              {/* Caption */}
              <div>
                <label className="block text-xs font-semibold text-ink/80 mb-1">
                  {isEn ? "Photo Caption (Optional)" : "फोटो विवरण / कैप्शन (वैकल्पिक)"}
                </label>
                <input
                  type="text"
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      if (imageUrl && !isUploadingImage) handleInsertImage(e);
                    }
                  }}
                  placeholder={isEn ? "e.g. Mahamati Shri Prannath Ji temple darshan" : "उदा. साढौली धाम साधन कुटीर दर्शन"}
                  className="w-full p-2.5 rounded-xl bg-field border border-line text-xs text-ink focus:border-gold-400 focus:outline-none font-devanagari"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-line">
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="px-4 py-2 rounded-xl bg-card border border-line text-xs text-ink/70"
              >
                {isEn ? "Cancel" : "रद्द करें"}
              </button>
              <button
                type="button"
                disabled={!imageUrl || isUploadingImage}
                onClick={handleInsertImage}
                className="px-5 py-2 rounded-xl bg-gold-gradient text-on-gold font-bold text-xs shadow-gold-sm disabled:opacity-50"
              >
                {isEn ? "Insert Photo" : "फोटो जोड़ें"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
