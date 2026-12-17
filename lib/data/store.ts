import {
  Book,
  Scripture,
  Video,
  AudioTrack,
  EventItem,
  Article,
  SpiritualTopic,
  DailyThought,
  PortalStats,
  SiteSettings,
  HolyDham,
  AboutSectionContent,
  ChitwaniBook,
  ChitwaniVideo,
  AdminCredentials,
} from "./types";

import {
  initialBooks,
  initialScriptures,
  initialVideos,
  initialAudioTracks,
  initialEvents,
  initialArticles,
  initialSpiritualTopics,
  initialDailyThought,
  initialStats,
  initialSettings,
  initialDhams,
  initialAboutContent,
  initialChitwaniBooks,
  initialChitwaniVideos,
} from "./seedData";
import { getCloudflareKV, getCloudflareR2 } from "@/lib/cloudflare/bindings";
import { getLocalStartOfDayMs, getLocalEndOfDayMs } from "@/lib/utils/dateUtils";

const defaultAdminCredentials: AdminCredentials = {
  username: "admin",
  email: "admin@sadhaulidham.com",
  password: "", // never held client-side; the server verifies
  updatedAt: new Date().toISOString(),
};

type Listener = () => void;

/** id of the <script> tag carrying the SSR snapshot into the client. */
export const SSR_STATE_ID = "__sadhauli_state__";

/**
 * Serializes the database snapshot so the client can hydrate from the exact data
 * the server rendered. Credentials are stripped - this payload is public.
 */
export function serializeSsrState(customSnap?: any): string {
  const snap = customSnap || getServerDatabaseSnapshot();
  if (!snap) return "null";
  const { adminCredentials, ...safe } = snap;
  // escape "<" so a value containing "</script>" cannot break out of the tag
  return JSON.stringify(safe).replace(/</g, "\\u003c");
}

export async function getLiveDatabaseSnapshot(): Promise<any> {
  // 1. In Cloudflare Workers runtime: read from KV binding directly
  const kv = getCloudflareKV();
  if (kv) {
    try {
      const liveData = await kv.get("paramdham_portal_data", "json");
      if (liveData) return liveData;
    } catch (err) {
      console.warn("[Store SSR] Failed to read from Cloudflare KV:", err);
    }
  }

  // 2. In Cloudflare Workers runtime: read from R2 bucket (__portal_db.json)
  const r2 = getCloudflareR2();
  if (r2) {
    try {
      const obj = await r2.get("__portal_db.json");
      if (obj) {
        const rawText =
          typeof obj.text === "function"
            ? await obj.text()
            : await new Response(obj.body).text();
        const r2Data = JSON.parse(rawText);
        if (r2Data && typeof r2Data === "object") return r2Data;
      }
    } catch (err) {
      console.warn("[Store SSR] Failed to read from Cloudflare R2:", err);
    }
  }

  // 3. In Node runtime: read local disk data/db.json
  return getServerDatabaseSnapshot();
}

function getServerDatabaseSnapshot(): any {
  if (typeof window === "undefined") {
    try {
      // Safe Node require that doesn't trigger Webpack bundling in client build
      const nodeRequire = eval("require");
      const fs = nodeRequire("fs");
      const path = nodeRequire("path");
      const dbPath = path.join(process.cwd(), "data", "db.json");
      if (fs.existsSync(dbPath)) {
        const raw = fs.readFileSync(dbPath, "utf-8");
        return JSON.parse(raw);
      }
    } catch {
      // Running in environment without fs
    }
  }
  return null;
}

/** Reads the snapshot the server embedded in the document (client-side only). */
function readEmbeddedSnapshot(): any {
  if (typeof document === "undefined") return null;
  try {
    const el = document.getElementById(SSR_STATE_ID);
    return el?.textContent ? JSON.parse(el.textContent) : null;
  } catch {
    return null;
  }
}

class DataStore {
  private books: Book[] = initialBooks;
  private scriptures: Scripture[] = initialScriptures;
  private videos: Video[] = initialVideos;
  private audioTracks: AudioTrack[] = initialAudioTracks;
  private events: EventItem[] = initialEvents;
  private articles: Article[] = initialArticles;
  private topics: SpiritualTopic[] = initialSpiritualTopics;
  private dailyThought: DailyThought = initialDailyThought;
  private stats: PortalStats = initialStats;
  private settings: SiteSettings = initialSettings;
  private dhams: HolyDham[] = initialDhams;
  private aboutContent: AboutSectionContent = initialAboutContent;
  private chitwaniBooks: ChitwaniBook[] = initialChitwaniBooks;
  private chitwaniVideos: ChitwaniVideo[] = initialChitwaniVideos;
  private adminCredentials: AdminCredentials = defaultAdminCredentials;

  private bookmarks: string[] = [];
  private readingHistory: { bookId: string; title: string; page: number; updatedAt: string }[] = [];
  private listeners: Listener[] = [];
  private initialized = false;
  private clientHydrated = false;
  private ssrSeeded = false;
  private isSyncing = false;
  private serverSaveQueue: Promise<void> = Promise.resolve();
  private inFlightSaves = new Map<string, { payload: string; promise: Promise<boolean> }>();

  constructor() {
    this.init();
  }

  private isClient(): boolean {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
  }

  /** Apply a raw database snapshot (disk on the server, embedded JSON on the client). */
  private applySnapshot(snapshot: any) {
    if (!snapshot) return;
    if (Array.isArray(snapshot.books)) this.books = snapshot.books;
    if (Array.isArray(snapshot.events)) this.events = snapshot.events;
    if (Array.isArray(snapshot.dhams)) this.dhams = snapshot.dhams;
    if (Array.isArray(snapshot.articles)) this.articles = snapshot.articles;
    if (Array.isArray(snapshot.videos)) this.videos = snapshot.videos;
    if (Array.isArray(snapshot.audioTracks)) this.audioTracks = snapshot.audioTracks;
    if (Array.isArray(snapshot.chitwaniBooks)) this.chitwaniBooks = snapshot.chitwaniBooks;
    if (Array.isArray(snapshot.chitwaniVideos)) this.chitwaniVideos = snapshot.chitwaniVideos;
    if (Array.isArray(snapshot.scriptures)) this.scriptures = snapshot.scriptures;
    if (Array.isArray(snapshot.topics)) this.topics = snapshot.topics;
    if (snapshot.dailyThought) this.dailyThought = snapshot.dailyThought;
    if (snapshot.settings) this.settings = snapshot.settings;
    if (snapshot.aboutContent) this.aboutContent = snapshot.aboutContent;
    // adminCredentials deliberately omitted here - it is never embedded in the
    // page. The server sets it separately below.
  }

  private init() {
    if (typeof window === "undefined") {
      // Server-side (Node.js runtime): load latest disk database for SSR
      const snapshot = getServerDatabaseSnapshot();
      if (snapshot) {
        this.applySnapshot(snapshot);
        if (snapshot.adminCredentials) this.adminCredentials = snapshot.adminCredentials;
      }
      return;
    }

    // Client-side. Deliberately do NOT read localStorage here: this constructor
    // runs at module-import time, i.e. before React hydrates. Seeding the store
    // from localStorage at this point makes the first client render disagree with
    // the server-rendered HTML, which is what produced the hydration failures
    // (React #418/#423/#425) and forced the whole tree to re-render on the client.
    // `hydrateFromClient()` is called from a mount effect instead - see
    // components/common/StoreHydrator.tsx.
    this.initialized = true;

    try {
      window.addEventListener("storage", () => {
        this.loadFromStorage();
        this.notify();
      });
      window.addEventListener("sadhauli_dham_store_updated", () => {
        this.loadFromStorage();
        this.notify();
      });
    } catch {
      // Ignore if window event listeners are unavailable
    }
  }

  /**
   * Load persisted client state and refresh from the server.
   * Must run *after* React has hydrated so the first client render matches SSR.
   */
  public hydrateFromClient(): void {
    if (!this.isClient() || this.clientHydrated) return;
    this.clientHydrated = true;
    this.ensureLoaded();

    // Only load localStorage collections if SSR snapshot was unavailable;
    // otherwise keep fresh server SSR state and only restore user bookmarks/history.
    if (!this.ssrSeeded) {
      this.loadFromStorage();
    } else {
      try {
        const storedBookmarks = localStorage.getItem("prannath_bookmarks_v2");
        if (storedBookmarks) this.bookmarks = JSON.parse(storedBookmarks);
        const storedHistory = localStorage.getItem("prannath_reading_history_v2");
        if (storedHistory) this.readingHistory = JSON.parse(storedHistory);
      } catch {}
    }

    this.notify();
    this.syncWithServer();
  }

  /**
   * Seed from the snapshot the server embedded in the page, so the first client
   * render is identical to the server HTML. Done lazily on first read rather
   * than in the constructor: the client bundle can execute before that <script>
   * tag has been parsed. Every public getter calls this.
   *
   * Without it the client starts from seedData.ts while the server rendered
   * from data/db.json, and any field that differs (a dham's photo count, say)
   * tears hydration down.
   */
  private ensureLoaded() {
    if (this.ssrSeeded || !this.isClient()) return;
    const snapshot = readEmbeddedSnapshot();
    // The tag may not be parsed yet on a very early read; stay unseeded and
    // retry on the next one rather than locking in the seed defaults.
    if (!snapshot) return;
    this.ssrSeeded = true;
    this.applySnapshot(snapshot);
  }

  // Asynchronously sync with the persistent Supabase cloud database (/api/data)
  public async syncWithServer(): Promise<void> {
    if (!this.isClient() || this.isSyncing) return;
    this.isSyncing = true;
    try {
      const res = await fetch(`/api/data?t=${Date.now()}&nocache=${Math.random()}`, {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache, no-store, must-revalidate",
          "Pragma": "no-cache",
        },
      });
      if (res.ok) {
        const serverData = await res.json();
        if (serverData && typeof serverData === "object") {
          const safeSetLocal = (k: string, val: any) => {
            try {
              localStorage.setItem(k, JSON.stringify(val));
            } catch (err) {
              console.warn(`[Store] Could not write ${k} to localStorage:`, err);
            }
          };

          if (Array.isArray(serverData.books)) {
            this.books = serverData.books;
            safeSetLocal("prannath_books_v2", this.books);
          }
          if (Array.isArray(serverData.events)) {
            this.events = serverData.events;
            safeSetLocal("prannath_events_v2", this.events);
          }
          if (Array.isArray(serverData.dhams)) {
            this.dhams = serverData.dhams;
            safeSetLocal("prannath_dhams_v2", this.dhams);
          }
          if (Array.isArray(serverData.articles)) {
            this.articles = serverData.articles;
            safeSetLocal("prannath_articles_v2", this.articles);
          }
          if (Array.isArray(serverData.videos)) {
            this.videos = serverData.videos;
            safeSetLocal("prannath_videos_v2", this.videos);
          }
          if (Array.isArray(serverData.audioTracks)) {
            this.audioTracks = serverData.audioTracks;
            safeSetLocal("prannath_audio_v2", this.audioTracks);
          }
          if (Array.isArray(serverData.chitwaniBooks)) {
            this.chitwaniBooks = serverData.chitwaniBooks;
            safeSetLocal("prannath_chitwani_books_v2", this.chitwaniBooks);
          }
          if (Array.isArray(serverData.chitwaniVideos)) {
            this.chitwaniVideos = serverData.chitwaniVideos;
            safeSetLocal("prannath_chitwani_videos_v2", this.chitwaniVideos);
          }
          if (serverData.dailyThought) {
            this.dailyThought = serverData.dailyThought;
            safeSetLocal("prannath_thought_v2", this.dailyThought);
          }
          if (serverData.settings) {
            this.settings = serverData.settings;
            safeSetLocal("prannath_settings_v2", this.settings);
          }
          if (serverData.aboutContent) {
            this.aboutContent = serverData.aboutContent;
            safeSetLocal("prannath_about_v2", this.aboutContent);
          }
          if (serverData.adminProfile) {
            // Profile only - the password is no longer sent to the browser.
            this.adminCredentials = {
              ...serverData.adminProfile,
              password: "",
            };
            safeSetLocal("prannath_admin_credentials_v2", {
              username: this.adminCredentials.username,
              email: this.adminCredentials.email,
              updatedAt: this.adminCredentials.updatedAt,
            });
          }

          this.notify();
        }
      }
    } catch (err) {
      console.warn("[Store] Server sync warning:", err);
    } finally {
      this.isSyncing = false;
    }
  }

  private loadFromStorage() {
    try {
      const storedBooks = localStorage.getItem("prannath_books_v2");
      if (storedBooks) {
        try {
          const parsed = JSON.parse(storedBooks);
          this.books = parsed.map((b: Book) => {
            if (b.pdfUrl && b.pdfUrl.includes("archive.org/download/tartam-vani-sample/")) {
              const filename = b.pdfUrl.split("/").pop() || "shri-bitak-saheb.pdf";
              return { ...b, pdfUrl: `/assets/${filename}` };
            }
            return b;
          });
        } catch {
          this.books = initialBooks;
        }
      }

      const storedVideos = localStorage.getItem("prannath_videos_v2");
      if (storedVideos) this.videos = JSON.parse(storedVideos);

      const storedAudio = localStorage.getItem("prannath_audio_v2");
      if (storedAudio) this.audioTracks = JSON.parse(storedAudio);

      const storedEvents = localStorage.getItem("prannath_events_v2");
      if (storedEvents) this.events = JSON.parse(storedEvents);

      const storedArticles = localStorage.getItem("prannath_articles_v2");
      if (storedArticles) this.articles = JSON.parse(storedArticles);

      const storedDhams = localStorage.getItem("prannath_dhams_v2");
      if (storedDhams) {
        try {
          const parsed: HolyDham[] = JSON.parse(storedDhams);
          this.dhams = parsed.map((d) => {
            const seed = initialDhams.find((s) => s.id === d.id);
            const images = d.images && d.images.length > 0 ? d.images : seed?.images || [d.imageUrl || "/assets/sadhauli-dham-2.jpg"];
            return {
              ...d,
              imageUrl: d.imageUrl || seed?.imageUrl || images[0],
              images,
            };
          });
        } catch {
          this.dhams = [...initialDhams];
        }
      }

      const storedAbout = localStorage.getItem("prannath_about_v2");
      if (storedAbout) this.aboutContent = JSON.parse(storedAbout);

      const storedChitwaniBooks = localStorage.getItem("prannath_chitwani_books_v2");
      if (storedChitwaniBooks) {
        try {
          const parsed = JSON.parse(storedChitwaniBooks);
          this.chitwaniBooks = parsed.map((cb: ChitwaniBook) => {
            if (cb.pdfUrl && cb.pdfUrl.includes("archive.org/download/tartam-vani-sample/")) {
              return { ...cb, pdfUrl: "/assets/chitwani-guide.pdf" };
            }
            return cb;
          });
        } catch {
          this.chitwaniBooks = initialChitwaniBooks;
        }
      }

      const storedChitwaniVideos = localStorage.getItem("prannath_chitwani_videos_v2");
      if (storedChitwaniVideos) this.chitwaniVideos = JSON.parse(storedChitwaniVideos);

      const storedThought = localStorage.getItem("prannath_thought_v2");
      if (storedThought) this.dailyThought = JSON.parse(storedThought);

      const storedSettings = localStorage.getItem("prannath_settings_v2");
      if (storedSettings) this.settings = JSON.parse(storedSettings);

      const storedBookmarks = localStorage.getItem("prannath_bookmarks_v2");
      if (storedBookmarks) this.bookmarks = JSON.parse(storedBookmarks);

      const storedHistory = localStorage.getItem("prannath_reading_history_v2");
      if (storedHistory) this.readingHistory = JSON.parse(storedHistory);

      const storedAdminAuth = localStorage.getItem("prannath_admin_credentials_v2");
      if (storedAdminAuth) {
        // Older builds cached a plaintext password here; drop it on read.
        const { password: _legacy, ...profile } = JSON.parse(storedAdminAuth) || {};
        this.adminCredentials = { ...this.adminCredentials, ...profile, password: "" };
      }
    } catch (e) {
      console.warn("Could not load from localStorage:", e);
    }
  }

  // Persist to server /api/data first (serialized to prevent race conditions),
  // then update client localStorage cache.
  public async saveToStorage(key: string, data: any): Promise<boolean> {
    if (!this.isClient()) return false;
    const now = Date.now();

    const keyMap: Record<string, string> = {
      prannath_books_v2: "books",
      prannath_videos_v2: "videos",
      prannath_audio_v2: "audioTracks",
      prannath_events_v2: "events",
      prannath_articles_v2: "articles",
      prannath_dhams_v2: "dhams",
      prannath_about_v2: "aboutContent",
      prannath_chitwani_books_v2: "chitwaniBooks",
      prannath_chitwani_videos_v2: "chitwaniVideos",
      prannath_thought_v2: "dailyThought",
      prannath_settings_v2: "settings",
      prannath_admin_credentials_v2: "adminCredentials",
    };

    const serverKey = keyMap[key];
    const cacheLocally = () => {
      try {
        const toCache =
          key === "prannath_admin_credentials_v2" && data
            ? { username: data.username, email: data.email, updatedAt: data.updatedAt }
            : data;
        localStorage.setItem(key, JSON.stringify(toCache));
        localStorage.setItem(`${key}_timestamp`, String(now));
        localStorage.setItem("prannath_last_global_mutation", String(now));
      } catch (e) {
        console.warn(`[Store] LocalStorage write error for ${key}:`, e);
      }

      try {
        window.dispatchEvent(
          new CustomEvent("sadhauli_dham_store_updated", {
            detail: { key, timestamp: now },
          })
        );
      } catch {}
    };

    if (!serverKey) {
      cacheLocally();
      return true;
    }

    const payload = JSON.stringify({ key: serverKey, data });
    const existing = this.inFlightSaves.get(serverKey);
    if (existing && existing.payload === payload) {
      return existing.promise;
    }

    const runSave = async (): Promise<boolean> => {
      try {
        const response = await fetch("/api/data", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-cache",
          },
          body: payload,
          keepalive: true,
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || result?.success === false) {
          console.error(`[Store] Server database save failed for ${serverKey}:`, {
            status: response.status,
            result,
          });
          return false;
        }
        cacheLocally();
        return true;
      } catch (err) {
        console.error(`[Store] Failed to POST ${serverKey} to /api/data:`, err);
        return false;
      }
    };

    const queuedPromise = this.serverSaveQueue.then(runSave, runSave);
    this.serverSaveQueue = queuedPromise.then(
      () => undefined,
      () => undefined
    );
    this.inFlightSaves.set(serverKey, { payload, promise: queuedPromise });
    queuedPromise.finally(() => {
      const current = this.inFlightSaves.get(serverKey);
      if (current?.promise === queuedPromise) {
        this.inFlightSaves.delete(serverKey);
      }
    });

    return queuedPromise;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public notify() {
    this.listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error("Error in store listener:", err);
      }
    });
  }

  // ==========================================
  // 1. HOLY DHAMS & SPIRITUAL CENTERS
  // ==========================================
  private resolveAllDhams(): HolyDham[] {
    const hasTypedEntries = this.dhams.some(
      (d) => d.sectionType === "center" || d.sectionType === "dham"
    );
    // Legacy snapshots only contained 2 untyped sample entries; upgrade seamlessly to the 6 homepage items.
    const source = hasTypedEntries ? this.dhams : initialDhams;
    return [...source].sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public getDhams(): HolyDham[] {
    this.ensureLoaded();
    return this.resolveAllDhams();
  }

  public getSpiritualCenters(): HolyDham[] {
    this.ensureLoaded();
    return this.resolveAllDhams().filter((d) => d.sectionType !== "dham");
  }

  public getSupremeDhams(): HolyDham[] {
    this.ensureLoaded();
    return this.resolveAllDhams().filter((d) => d.sectionType === "dham");
  }

  public getDhamById(id: string): HolyDham | undefined {
    this.ensureLoaded();
    return this.resolveAllDhams().find((d) => d.id === id);
  }

  public addDham(dham: Omit<HolyDham, "id">): HolyDham {
    this.ensureLoaded();
    const current = this.resolveAllDhams();
    const newDham: HolyDham = {
      ...dham,
      sectionType: dham.sectionType || "dham",
      id: `dham-${Date.now()}`,
      order: dham.order || current.length + 1,
    };
    this.dhams = [...current, newDham];
    this.notify();
    return newDham;
  }

  public updateDham(id: string, updates: Partial<HolyDham>): boolean {
    this.ensureLoaded();
    const current = this.resolveAllDhams();
    const idx = current.findIndex((d) => d.id === id);
    if (idx === -1) return false;
    current[idx] = { ...current[idx], ...updates };
    this.dhams = current;
    this.notify();
    return true;
  }

  public deleteDham(id: string): boolean {
    this.ensureLoaded();
    const current = this.resolveAllDhams();
    const next = current.filter((d) => d.id !== id);
    if (next.length !== current.length) {
      this.dhams = next;
      this.notify();
      return true;
    }
    return false;
  }

  // ==========================================
  // 2. BOOKS & SCRIPTURES
  // ==========================================
  public getBooks(): Book[] {
    this.ensureLoaded();
    return [...this.books];
  }

  public getBookById(id: string): Book | undefined {
    this.ensureLoaded();
    return this.books.find((b) => b.id === id);
  }

  public getBooksByCategory(category: string): Book[] {
    this.ensureLoaded();
    return this.books.filter((b) => b.category === category);
  }

  public getFeaturedBooks(): Book[] {
    this.ensureLoaded();
    return this.books.filter((b) => b.featured);
  }

  public addBook(book: any): Book {
    this.ensureLoaded();
    const newBook: Book = {
      id: `book-${Date.now()}`,
      createdAt: new Date().toISOString().split("T")[0],
      updatedAt: new Date().toISOString().split("T")[0],
      ...book,
    };
    this.books.push(newBook);
    this.notify();
    return newBook;
  }

  public updateBook(id: string, updates: Partial<Book>): boolean {
    this.ensureLoaded();
    const idx = this.books.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    this.books[idx] = {
      ...this.books[idx],
      ...updates,
      updatedAt: new Date().toISOString().split("T")[0],
    };
    this.notify();
    return true;
  }

  public deleteBook(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.books.length;
    this.books = this.books.filter((b) => b.id !== id);
    if (this.books.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  public getScriptures(): Scripture[] {
    this.ensureLoaded();
    return [...this.scriptures];
  }

  public getScriptureById(id: string): Scripture | undefined {
    this.ensureLoaded();
    return this.scriptures.find((s) => s.id === id);
  }

  // ==========================================
  // 3. CHITWANI BOOKS & VIDEOS
  // ==========================================
  public getChitwaniBooks(): ChitwaniBook[] {
    this.ensureLoaded();
    return [...this.chitwaniBooks];
  }

  public getChitwaniBookById(id: string): ChitwaniBook | undefined {
    this.ensureLoaded();
    return this.chitwaniBooks.find((cb) => cb.id === id);
  }

  public addChitwaniBook(book: Omit<ChitwaniBook, "id">): ChitwaniBook {
    this.ensureLoaded();
    const newBook: ChitwaniBook = { ...book, id: `chitwani-book-${Date.now()}` };
    this.chitwaniBooks.push(newBook);
    this.notify();
    return newBook;
  }

  public updateChitwaniBook(id: string, updates: Partial<ChitwaniBook>): boolean {
    this.ensureLoaded();
    const idx = this.chitwaniBooks.findIndex((cb) => cb.id === id);
    if (idx === -1) return false;
    this.chitwaniBooks[idx] = { ...this.chitwaniBooks[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteChitwaniBook(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.chitwaniBooks.length;
    this.chitwaniBooks = this.chitwaniBooks.filter((cb) => cb.id !== id);
    if (this.chitwaniBooks.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  public getChitwaniVideos(): ChitwaniVideo[] {
    this.ensureLoaded();
    return [...this.chitwaniVideos];
  }

  public addChitwaniVideo(video: Omit<ChitwaniVideo, "id">): ChitwaniVideo {
    this.ensureLoaded();
    const newVideo: ChitwaniVideo = { ...video, id: `chitwani-vid-${Date.now()}` };
    this.chitwaniVideos.unshift(newVideo);
    this.notify();
    return newVideo;
  }

  public updateChitwaniVideo(id: string, updates: Partial<ChitwaniVideo>): boolean {
    this.ensureLoaded();
    const idx = this.chitwaniVideos.findIndex((v) => v.id === id);
    if (idx === -1) return false;
    this.chitwaniVideos[idx] = { ...this.chitwaniVideos[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteChitwaniVideo(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.chitwaniVideos.length;
    this.chitwaniVideos = this.chitwaniVideos.filter((v) => v.id !== id);
    if (this.chitwaniVideos.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  // ==========================================
  // 4. ARTICLES & BLOGS & PHILOSOPHY
  // ==========================================
  public getArticles(): Article[] {
    this.ensureLoaded();
    return [...this.articles];
  }

  public getArticlesByCategory(cat: string): Article[] {
    this.ensureLoaded();
    return this.articles.filter((a) => a.category === cat);
  }

  public getPrannathArticles(): Article[] {
    return this.getArticlesByCategory("prannath-ji");
  }

  public getAdhyatmikBlogs(): Article[] {
    this.ensureLoaded();
    return this.articles.filter(
      (a) => a.category !== "prannath-ji" && a.category !== "chitwani"
    );
  }

  public getChitwaniArticles(): Article[] {
    return this.getArticlesByCategory("chitwani");
  }

  public getArticleById(id: string): Article | undefined {
    this.ensureLoaded();
    return this.articles.find((a) => a.id === id || a.slug === id);
  }

  public getArticleBySlug(slug: string): Article | undefined {
    return this.getArticleById(slug);
  }

  public addArticle(art: Omit<Article, "id" | "publishedAt">): Article {
    this.ensureLoaded();
    const newArticle: Article = {
      ...art,
      id: `art-${Date.now()}`,
      publishedAt: new Date().toISOString().split("T")[0],
    };
    this.articles.unshift(newArticle);
    this.notify();
    return newArticle;
  }

  public updateArticle(id: string, updates: Partial<Article>): boolean {
    this.ensureLoaded();
    const idx = this.articles.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    this.articles[idx] = { ...this.articles[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteArticle(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.articles.length;
    this.articles = this.articles.filter((a) => a.id !== id);
    if (this.articles.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  public getSpiritualTopics(): SpiritualTopic[] {
    this.ensureLoaded();
    return [...this.topics];
  }

  // ==========================================
  // 5. FESTIVAL EVENTS & EARLIEST UPCOMING EVENT
  // ==========================================
  public getEvents(): EventItem[] {
    this.ensureLoaded();
    return [...this.events].sort((a, b) => {
      const aMs = getLocalStartOfDayMs(a.startAt) ?? new Date(a.startAt).getTime();
      const bMs = getLocalStartOfDayMs(b.startAt) ?? new Date(b.startAt).getTime();
      return aMs - bMs;
    });
  }

  public getEarliestUpcomingEvent(): EventItem | null {
    this.ensureLoaded();
    const now = Date.now();
    const active = this.getEvents().filter(
      (e) => e.status !== "completed" && e.status !== "cancelled"
    );

    // 1. Prefer any event explicitly marked live
    const live = active.find((e) => e.status === "live");
    if (live) return live;

    // 2. Otherwise pick the earliest ongoing or upcoming event (end-of-day inclusive)
    const upcoming = active.find((e) => {
      const endMs =
        getLocalEndOfDayMs(e.endAt || e.startAt) ??
        new Date(e.endAt || e.startAt).getTime();
      return !isNaN(endMs) && endMs >= now;
    });

    return upcoming || null;
  }

  public getNextUpcomingEvent(): EventItem | null {
    return this.getEarliestUpcomingEvent();
  }

  public addEvent(event: Omit<EventItem, "id">): EventItem {
    this.ensureLoaded();
    const newEvent: EventItem = { ...event, id: `event-${Date.now()}` };
    this.events.push(newEvent);
    this.notify();
    return newEvent;
  }

  public updateEvent(id: string, updates: Partial<EventItem>): boolean {
    this.ensureLoaded();
    const idx = this.events.findIndex((e) => e.id === id);
    if (idx === -1) return false;
    this.events[idx] = { ...this.events[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteEvent(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.events.length;
    this.events = this.events.filter((e) => e.id !== id);
    if (this.events.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  // ==========================================
  // 6. VIDEOS
  // ==========================================
  public getVideos(): Video[] {
    this.ensureLoaded();
    return [...this.videos];
  }

  public getFeaturedVideos(): Video[] {
    this.ensureLoaded();
    return this.videos.filter((v) => v.featured);
  }

  public addVideo(video: any): Video {
    this.ensureLoaded();
    const newVideo: Video = {
      id: `vid-${Date.now()}`,
      publishedAt: new Date().toISOString().split("T")[0],
      ...video,
    };
    this.videos.unshift(newVideo);
    this.notify();
    return newVideo;
  }

  public updateVideo(id: string, updates: Partial<Video>): boolean {
    this.ensureLoaded();
    const idx = this.videos.findIndex((v) => v.id === id);
    if (idx === -1) return false;
    this.videos[idx] = { ...this.videos[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteVideo(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.videos.length;
    this.videos = this.videos.filter((v) => v.id !== id);
    if (this.videos.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  // ==========================================
  // 7. AUDIO TRACKS
  // ==========================================
  public getAudioTracks(): AudioTrack[] {
    this.ensureLoaded();
    return [...this.audioTracks].sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  public addAudioTrack(track: Omit<AudioTrack, "id">): AudioTrack {
    this.ensureLoaded();
    const newTrack: AudioTrack = {
      ...track,
      id: `audio-${Date.now()}`,
      order: track.order || this.audioTracks.length + 1,
    };
    this.audioTracks.push(newTrack);
    this.notify();
    return newTrack;
  }

  public updateAudioTrack(id: string, updates: Partial<AudioTrack>): boolean {
    this.ensureLoaded();
    const idx = this.audioTracks.findIndex((a) => a.id === id);
    if (idx === -1) return false;
    this.audioTracks[idx] = { ...this.audioTracks[idx], ...updates };
    this.notify();
    return true;
  }

  public deleteAudioTrack(id: string): boolean {
    this.ensureLoaded();
    const initialLen = this.audioTracks.length;
    this.audioTracks = this.audioTracks.filter((a) => a.id !== id);
    if (this.audioTracks.length !== initialLen) {
      this.notify();
      return true;
    }
    return false;
  }

  // ==========================================
  // 8. DAILY THOUGHT
  // ==========================================
  public getDailyThought(): DailyThought {
    this.ensureLoaded();
    return { ...this.dailyThought };
  }

  public updateDailyThought(thought: Partial<DailyThought>): void {
    this.ensureLoaded();
    this.dailyThought = { ...this.dailyThought, ...thought };
    this.notify();
  }

  // ==========================================
  // 9. SITE SETTINGS
  // ==========================================
  public getSettings(): SiteSettings {
    this.ensureLoaded();
    return { ...this.settings };
  }

  public updateSettings(settings: Partial<SiteSettings>): void {
    this.ensureLoaded();
    this.settings = { ...this.settings, ...settings };
    this.notify();
  }

  // ==========================================
  // 10. ABOUT CONTENT
  // ==========================================
  public getAboutContent(): AboutSectionContent {
    this.ensureLoaded();
    return { ...this.aboutContent };
  }

  public updateAboutContent(content: Partial<AboutSectionContent>): void {
    this.ensureLoaded();
    this.aboutContent = { ...this.aboutContent, ...content };
    this.notify();
  }

  // ==========================================
  // 11. ADMIN AUTH & CREDENTIALS
  // ==========================================
  public getAdminCredentials(): AdminCredentials {
    this.ensureLoaded();
    return { ...this.adminCredentials };
  }

  public updateAdminCredentials(creds: Partial<AdminCredentials>): void {
    this.ensureLoaded();
    this.adminCredentials = {
      ...this.adminCredentials,
      ...creds,
      updatedAt: new Date().toISOString(),
    };
    this.notify();
  }

  /**
   * Ask the server whether these credentials are valid.
   *
   * This used to compare against a password the client had been handed by
   * /api/data - which meant anyone could read it. The browser now only ever
   * learns a yes/no.
   */
  public async verifyAdminCredentials(user: string, pass: string): Promise<boolean> {
    try {
      const res = await fetch("/api/data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "verifyAdmin", data: { user, pass } }),
        cache: "no-store",
      });
      if (!res.ok) return false;
      const json = await res.json();
      return json?.ok === true;
    } catch {
      return false;
    }
  }

  public isAdminAuthenticated(): boolean {
    if (!this.isClient()) return false;
    return localStorage.getItem("prannath_admin_session") === "true";
  }

  public setAdminSession(auth: boolean, email?: string): void {
    if (!this.isClient()) return;
    if (auth) {
      localStorage.setItem("prannath_admin_session", "true");
      if (email) {
        localStorage.setItem("prannath_admin_email", email);
      }
    } else {
      localStorage.removeItem("prannath_admin_session");
      localStorage.removeItem("prannath_admin_email");
    }
    this.notify();
  }

  // ==========================================
  // 12. STATS & BOOKMARKS & HISTORY
  // ==========================================
  public getStats(): PortalStats {
    this.ensureLoaded();
    return {
      pdfBooksCount: this.books.length + this.chitwaniBooks.length,
      videosCount: this.videos.length + this.chitwaniVideos.length,
      seekersCount: this.stats.seekersCount || 108000,
      countriesCount: this.stats.countriesCount || 45,
    };
  }

  public getBookmarks(): string[] {
    this.ensureLoaded();
    return [...this.bookmarks];
  }

  public toggleBookmark(bookId: string): boolean {
    this.ensureLoaded();
    const idx = this.bookmarks.indexOf(bookId);
    let isBookmarked = false;
    if (idx > -1) {
      this.bookmarks.splice(idx, 1);
    } else {
      this.bookmarks.push(bookId);
      isBookmarked = true;
    }
    this.saveToStorage("prannath_bookmarks_v2", this.bookmarks);
    this.notify();
    return isBookmarked;
  }

  public isBookmarked(bookId: string): boolean {
    this.ensureLoaded();
    return this.bookmarks.includes(bookId);
  }

  public saveReadingProgress(bookId: string, title: string, page: number): void {
    this.ensureLoaded();
    const existing = this.readingHistory.findIndex((h) => h.bookId === bookId);
    const item = { bookId, title, page, updatedAt: new Date().toISOString() };
    if (existing > -1) {
      this.readingHistory[existing] = item;
    } else {
      this.readingHistory.unshift(item);
      if (this.readingHistory.length > 20) this.readingHistory.pop();
    }
    this.saveToStorage("prannath_reading_history_v2", this.readingHistory);
    this.notify();
  }

  public getReadingProgress(bookId: string): number {
    this.ensureLoaded();
    const record = this.readingHistory.find((h) => h.bookId === bookId);
    return record ? record.page : 1;
  }

  public getReadingHistory() {
    this.ensureLoaded();
    return [...this.readingHistory];
  }

  public getRecentReadingHistory() {
    return this.getReadingHistory();
  }

  public resetToDefaults(): void {
    this.books = [...initialBooks];
    this.events = [...initialEvents];
    this.dhams = [...initialDhams];
    this.articles = [...initialArticles];
    this.videos = [...initialVideos];
    this.audioTracks = [...initialAudioTracks];
    this.chitwaniBooks = [...initialChitwaniBooks];
    this.chitwaniVideos = [...initialChitwaniVideos];
    this.dailyThought = { ...initialDailyThought };
    this.settings = { ...initialSettings };
    this.aboutContent = { ...initialAboutContent };
    this.adminCredentials = { ...defaultAdminCredentials };
    if (this.isClient()) {
      localStorage.clear();
    }
    this.notify();
  }
}

export const store = new DataStore();
