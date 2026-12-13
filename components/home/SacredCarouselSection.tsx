"use client";

import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { MapPin, Sparkles, Compass, X } from "lucide-react";

export interface SacredCarouselItem {
  id: string;
  title: string;
  location: string;
  tag: string;
  counterText: string;
  description: string;
  image: string;
  mapUrl?: string;
  mapLabel: string;
}

interface SacredCarouselSectionProps {
  id: string;
  badgeIcon: React.ReactNode;
  badgeText: string;
  heading: string;
  subtitle: string;
  items: SacredCarouselItem[];
  sectionBackgroundClass: string;
  edgeFadeHex: string;
  detailsLabel: string;
  getDotLabel: (index: number) => string;
}

const AUTO_SLIDE_MS = 3200;
const TRANSITION_MS = 650;

/**
 * Compact, arrow-free, auto-sliding centered horizontal carousel with soft edge
 * fades, active spotlight scaling, mobile touch swipe, and a detail modal.
 */
export const SacredCarouselSection: React.FC<SacredCarouselSectionProps> = ({
  id,
  badgeIcon,
  badgeText,
  heading,
  subtitle,
  items,
  sectionBackgroundClass,
  edgeFadeHex,
  detailsLabel,
  getDotLabel,
}) => {
  const count = items.length;
  // Render 3 copies so both left and right neighbors are always visible when centered
  const extendedItems = count > 1 ? [...items, ...items, ...items] : items;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const resetTimerRef = useRef<number | null>(null);

  const [{ index: trackIndex, animate: isTransitionEnabled }, setSlideState] =
    useState({ index: count > 1 ? count : 0, animate: false });
  const [stepPx, setStepPx] = useState(0);
  const [centerOffset, setCenterOffset] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [interactionTick, setInteractionTick] = useState(0);
  const [selectedItem, setSelectedItem] = useState<SacredCarouselItem | null>(
    null
  );

  const dragRef = useRef<{
    active: boolean;
    mode: "touch" | "pointer" | null;
    pointerId: number | null;
    startX: number;
    startY: number;
    lastDx: number;
    lockedAxis: "x" | "y" | null;
    moved: boolean;
  }>({
    active: false,
    mode: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastDx: 0,
    lockedAxis: null,
    moved: false,
  });

  const activeIndex = count > 0 ? ((trackIndex % count) + count) % count : 0;

  const measureLayout = useCallback(() => {
    const viewport = viewportRef.current;
    const first = cardRefs.current[0];
    const second = cardRefs.current[1];
    if (!viewport || !first) return;

    const cardWidth = first.offsetWidth;
    const step = second ? second.offsetLeft - first.offsetLeft : cardWidth;
    setStepPx(step);
    setCenterOffset((viewport.clientWidth - cardWidth) / 2);
  }, []);

  useLayoutEffect(() => {
    measureLayout();
    const viewport = viewportRef.current;
    if (!viewport || typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measureLayout);
      return () => window.removeEventListener("resize", measureLayout);
    }

    const ro = new ResizeObserver(() => measureLayout());
    ro.observe(viewport);
    return () => ro.disconnect();
  }, [measureLayout, count]);

  const clearResetTimer = () => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  };

  // Silently re-center into the middle copy [count, 2*count - 1] after edge transitions
  const normalizeMiddleIndex = useCallback(() => {
    clearResetTimer();
    if (count <= 1) return;

    setSlideState((prev) => {
      if (prev.index >= count && prev.index < count * 2) {
        return prev;
      }
      const normalized = count + (((prev.index % count) + count) % count);
      return { index: normalized, animate: false };
    });
  }, [count]);

  const scheduleNormalizeIfNeeded = useCallback(
    (targetIndex: number) => {
      if (targetIndex < count || targetIndex >= count * 2) {
        resetTimerRef.current = window.setTimeout(() => {
          normalizeMiddleIndex();
        }, TRANSITION_MS + 40);
      }
    },
    [count, normalizeMiddleIndex]
  );

  const goNext = useCallback(() => {
    if (count <= 1) return;
    clearResetTimer();

    const base =
      trackIndex >= count && trackIndex < count * 2
        ? trackIndex
        : count + (((trackIndex % count) + count) % count);
    const next = base + 1;

    setSlideState({ index: next, animate: true });
    scheduleNormalizeIfNeeded(next);
  }, [count, trackIndex, scheduleNormalizeIfNeeded]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    clearResetTimer();

    const base =
      trackIndex >= count && trackIndex < count * 2
        ? trackIndex
        : count + (((trackIndex % count) + count) % count);
    const prev = base - 1;

    setSlideState({ index: prev, animate: true });
    scheduleNormalizeIfNeeded(prev);
  }, [count, trackIndex, scheduleNormalizeIfNeeded]);

  const goToSlide = useCallback(
    (targetIdx: number) => {
      if (count <= 1) return;
      clearResetTimer();
      const clamped = ((targetIdx % count) + count) % count;
      setSlideState({ index: count + clamped, animate: true });
      setInteractionTick((t) => t + 1);
    },
    [count]
  );

  // Continuous automatic horizontal sliding (pauses while dragging or modal is open)
  useEffect(() => {
    if (count <= 1 || isDragging || selectedItem !== null) return;
    const timer = window.setInterval(() => {
      goNext();
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [count, isDragging, selectedItem, interactionTick, goNext]);

  // Escape key and body scroll lock for the detail modal
  useEffect(() => {
    if (!selectedItem) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedItem(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedItem]);

  useEffect(() => {
    return () => clearResetTimer();
  }, []);

  const beginSwipe = (
    mode: "touch" | "pointer",
    clientX: number,
    clientY: number,
    pointerId: number | null = null
  ) => {
    if (count <= 1) return;
    clearResetTimer();
    if (trackIndex < count || trackIndex >= count * 2) {
      const normalized = count + (((trackIndex % count) + count) % count);
      setSlideState({ index: normalized, animate: false });
    }

    dragRef.current = {
      active: true,
      mode,
      pointerId,
      startX: clientX,
      startY: clientY,
      lastDx: 0,
      lockedAxis: null,
      moved: false,
    };
  };

  const moveSwipe = (
    clientX: number,
    clientY: number,
    onHorizontalLock?: () => void
  ) => {
    const drag = dragRef.current;
    if (!drag.active) return;

    const dx = clientX - drag.startX;
    const dy = clientY - drag.startY;

    if (!drag.lockedAxis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.lockedAxis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (drag.lockedAxis === "y") {
        drag.active = false;
        drag.mode = null;
        return;
      }
      setIsDragging(true);
      onHorizontalLock?.();
    }

    if (drag.lockedAxis === "x") {
      drag.moved = true;
      drag.lastDx = dx;
      setDragOffset(dx);
    }
  };

  const finishSwipe = (onRelease?: (pointerId: number) => void) => {
    const drag = dragRef.current;
    if (!drag.active) return;

    const finalOffset = drag.lastDx;
    const capturedId = drag.pointerId;
    drag.active = false;
    drag.mode = null;
    drag.lockedAxis = null;
    drag.lastDx = 0;
    setIsDragging(false);
    setDragOffset(0);

    if (capturedId !== null) {
      onRelease?.(capturedId);
    }

    const threshold = Math.min(60, Math.max(30, stepPx * 0.12));
    if (finalOffset < -threshold) {
      goNext();
      setInteractionTick((t) => t + 1);
    } else if (finalOffset > threshold) {
      goPrev();
      setInteractionTick((t) => t + 1);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length !== 1) return;
    if ((e.target as HTMLElement).closest("a, button")) return;
    beginSwipe("touch", e.touches[0].clientX, e.touches[0].clientY, null);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragRef.current.mode !== "touch" || e.touches.length !== 1) return;
    moveSwipe(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleTouchEnd = () => {
    if (dragRef.current.mode !== "touch") return;
    finishSwipe();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    if ((e.target as HTMLElement).closest("a, button")) return;
    beginSwipe("pointer", e.clientX, e.clientY, e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.mode !== "pointer") return;
    moveSwipe(e.clientX, e.clientY, () => {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
    });
  };

  const endPointerDrag = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current.mode !== "pointer") return;
    finishSwipe((pointerId) => {
      if (!e) return;
      try {
        if (e.currentTarget.hasPointerCapture(pointerId)) {
          e.currentTarget.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore release errors
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
      setInteractionTick((t) => t + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
      setInteractionTick((t) => t + 1);
    }
  };

  const translateX = centerOffset - trackIndex * stepPx + dragOffset;

  return (
    <section
      id={id}
      className={`py-12 sm:py-16 lg:py-20 ${sectionBackgroundClass} relative border-b border-line scroll-mt-20 overflow-hidden`}
    >
      {/* Ambient background glow */}
      <div className="absolute top-1/3 left-1/5 -translate-y-1/2 w-96 h-96 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-1/5 w-96 h-96 bg-[#781A1A]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-7 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FAF3E8] border border-amber-300/70 text-[#8C6D37] text-xs font-bold uppercase tracking-[0.15em] mb-3 shadow-2xs">
            {badgeIcon}
            <span>{badgeText}</span>
          </div>

          <h2 className="text-2xl sm:text-3xl lg:text-[2.5rem] font-extrabold text-[#781A1A] font-spiritual-heading leading-tight mb-2.5 tracking-tight">
            {heading}
          </h2>

          <p className="text-xs sm:text-sm lg:text-base text-stone-600 max-w-2xl mx-auto leading-relaxed">
            {subtitle}
          </p>

          {/* Subtle center gold accent rule */}
          <div className="mx-auto mt-4 h-[3px] w-14 rounded-full bg-gradient-to-r from-amber-500/40 via-[#B87A1E] to-amber-500/40" />
        </div>

        {/* Centered Horizontal Carousel Region (No Arrows) */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={heading}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          className="relative focus:outline-none"
        >
          {/* Clipped Carousel Viewport with Soft Edge Fades */}
          <div
            ref={viewportRef}
            className="relative overflow-hidden py-4 -mx-4 sm:mx-0 touch-pan-y select-none"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endPointerDrag}
            onPointerCancel={endPointerDrag}
          >
            {/* Soft Left & Right Edge Fades */}
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to right, ${edgeFadeHex} 0%, transparent 100%)`,
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-7 sm:w-14 lg:w-24 z-10"
            />
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(to left, ${edgeFadeHex} 0%, transparent 100%)`,
              }}
              className="pointer-events-none absolute inset-y-0 right-0 w-7 sm:w-14 lg:w-24 z-10"
            />

            {/* Sliding Horizontal Track */}
            <div
              ref={trackRef}
              onTransitionEnd={(e) => {
                if (e.target === trackRef.current && e.propertyName === "transform") {
                  normalizeMiddleIndex();
                }
              }}
              style={{
                transform: `translate3d(${translateX}px, 0, 0)`,
                transition:
                  isDragging || !isTransitionEnabled || stepPx === 0
                    ? "none"
                    : `transform ${TRANSITION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
              className={`flex items-stretch gap-4 sm:gap-6 will-change-transform ${
                isDragging ? "cursor-grabbing" : "cursor-grab"
              }`}
            >
              {extendedItems.map((item, idx) => {
                const logicalIdx = idx % count;
                const isCentered = idx === trackIndex;
                const isMiddleCopy = idx >= count && idx < count * 2;

                return (
                  <article
                    key={`${item.id}-${idx}`}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    aria-hidden={!isMiddleCopy ? "true" : undefined}
                    role={isMiddleCopy ? "group" : undefined}
                    aria-roledescription={isMiddleCopy ? "slide" : undefined}
                    aria-label={
                      isMiddleCopy
                        ? `${logicalIdx + 1} of ${count}: ${item.title}`
                        : undefined
                    }
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a, button")) return;
                      if (dragRef.current.moved) return;
                      if (isCentered) {
                        setSelectedItem(item);
                        return;
                      }
                      clearResetTimer();
                      setSlideState({ index: idx, animate: true });
                      setInteractionTick((t) => t + 1);
                      scheduleNormalizeIfNeeded(idx);
                    }}
                    className={`w-[268px] sm:w-[310px] lg:w-[348px] shrink-0 flex flex-col bg-[#FFFFFF] rounded-2xl border overflow-hidden transition-[transform,opacity,box-shadow,border-color] duration-500 ease-out cursor-pointer ${
                      isCentered
                        ? "scale-100 opacity-100 border-amber-300/90 shadow-[0_14px_34px_-8px_rgba(120,26,26,0.14),0_6px_18px_-4px_rgba(184,134,11,0.14)]"
                        : "scale-[0.94] opacity-80 hover:opacity-95 border-amber-200/70 shadow-[0_6px_20px_-8px_rgba(38,40,42,0.08)]"
                    }`}
                  >
                    {/* Clean Compact Image */}
                    <div className="relative h-44 sm:h-48 lg:h-52 w-full overflow-hidden bg-stone-900 group">
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        sizes="(max-width: 640px) 268px, (max-width: 1024px) 310px, 348px"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 pointer-events-none"
                        priority={idx === count}
                      />
                    </div>

                    {/* Compact Footer Content */}
                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-2.5 bg-[#FDFAF6]">
                      <h3 className="text-base sm:text-lg font-bold font-spiritual-heading text-[#781A1A] leading-snug line-clamp-2">
                        {item.title}
                      </h3>

                      <div className="flex items-center justify-between gap-2">
                        {item.mapUrl ? (
                          <a
                            href={item.mapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={!isMiddleCopy ? -1 : undefined}
                            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#9D7A1C] hover:text-[#781A1A] hover:underline transition-colors truncate"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#B87A1E] shrink-0" />
                            <span className="truncate">{item.location}</span>
                          </a>
                        ) : (
                          <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#9D7A1C] truncate">
                            <MapPin className="w-3.5 h-3.5 text-[#B87A1E] shrink-0" />
                            <span className="truncate">{item.location}</span>
                          </p>
                        )}

                        <button
                          type="button"
                          tabIndex={!isMiddleCopy ? -1 : undefined}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedItem(item);
                          }}
                          className="text-[11px] sm:text-xs font-semibold text-[#8C6D37] hover:text-[#781A1A] shrink-0 transition-colors"
                        >
                          {detailsLabel} ›
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Minimal Centered Dot Indicators (No Arrows) */}
          <div className="mt-3 sm:mt-4 flex items-center justify-center gap-2">
            {items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goToSlide(idx)}
                aria-label={getDotLabel(idx)}
                aria-current={idx === activeIndex ? "true" : undefined}
                className={`rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-2.5 h-2.5 bg-[#B87A1E] shadow-2xs"
                    : "w-1.5 h-1.5 bg-amber-900/25 hover:bg-amber-700/50"
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Tap-to-View Detail Modal */}
      {selectedItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`modal-title-${selectedItem.id}`}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-xs animate-fade-in"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#FDFAF6] rounded-2xl sm:rounded-3xl border border-amber-300/80 shadow-[0_24px_60px_-12px_rgba(38,40,42,0.35)]"
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close details"
                className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-[#781A1A] border border-amber-300/70 shadow-md flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Modal Image */}
              <div className="relative h-56 sm:h-72 w-full bg-stone-900 overflow-hidden">
                <Image
                  src={selectedItem.image}
                  alt={selectedItem.title}
                  fill
                  sizes="(max-width: 640px) 100vw, 576px"
                  className="object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-black/20 pointer-events-none" />

                <div className="absolute top-3.5 left-3.5 right-14 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md border border-amber-300/70 text-[#781A1A] font-bold text-xs shadow-xs">
                    <MapPin className="w-3.5 h-3.5 text-[#B87A1E]" />
                    <span>{selectedItem.location}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-600 to-[#B8860B] text-white font-semibold text-xs shadow-xs tracking-wide">
                    <Sparkles className="w-3 h-3 text-amber-200" />
                    <span>{selectedItem.tag}</span>
                  </span>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-5 sm:p-7 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#8C6D37] uppercase tracking-widest flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#B87A1E]" />
                    <span>{selectedItem.counterText}</span>
                  </span>
                </div>

                <h3
                  id={`modal-title-${selectedItem.id}`}
                  className="text-xl sm:text-2xl font-bold font-spiritual-heading text-[#781A1A] leading-snug"
                >
                  {selectedItem.title}
                </h3>

                {/* Heritage Decorative Divider */}
                <div className="flex items-center gap-2">
                  <div className="h-[2px] w-12 bg-gradient-to-r from-amber-600 to-[#B8860B] rounded-full" />
                  <div className="h-1.5 w-1.5 rotate-45 bg-[#B8860B] rounded-[1px]" />
                  <div className="h-[1px] w-8 bg-amber-300/60 rounded-full" />
                </div>

                <p className="text-sm sm:text-base text-stone-700 leading-relaxed font-devanagari">
                  {selectedItem.description}
                </p>

                {selectedItem.mapUrl && (
                  <div className="pt-3 border-t border-amber-100 flex items-center justify-end">
                    <a
                      href={selectedItem.mapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#781A1A] bg-gradient-to-r from-[#FAF3E8] to-[#FFF9F0] border border-amber-300/80 hover:border-amber-500 hover:bg-amber-50/60 px-4 py-2 rounded-xl shadow-2xs hover:shadow-xs transition-all active:scale-95 group/btn"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#B87A1E] group-hover/btn:scale-110 transition-transform" />
                      <span>{selectedItem.mapLabel}</span>
                      <span className="text-amber-700/70 text-xs group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform">
                        ↗
                      </span>
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
};
