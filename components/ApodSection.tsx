"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import type { Article } from "@/lib/types";
import ImageLightbox from "./ImageLightbox";

export default function ApodSection({ apod }: { apod: Article | null }) {
  const [open, setOpen] = useState(false);
  const [broken, setBroken] = useState(false);
  if (!apod) return null;

  const title = (apod.title || "").replace(/^NASA Picture of the Day:\s*/i, "");
  const date = Date.parse(apod.publishedAt)
    ? new Date(apod.publishedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    : "";
  const showImage = !!apod.imageUrl && !broken;

  return (
    <div className="container mx-auto px-5 max-w-6xl">
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <span className="section-title">NASA Astronomy Picture of the Day</span>
        <span className="h-px flex-1 bg-gradient-to-r from-neon-cyan/40 to-transparent" />
      </div>

      <motion.article
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="card overflow-hidden grid lg:grid-cols-5"
      >
        <div className="lg:col-span-3 relative bg-black min-h-[230px] sm:min-h-[380px] lg:min-h-[460px]">
          {showImage ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="absolute inset-0 w-full h-full cursor-zoom-in group"
              aria-label={`View ${title} full size`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                referrerPolicy="no-referrer"
                src={apod.imageUrl}
                alt={title}
                onError={() => setBroken(true)}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
            </button>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center text-ink-muted text-sm">
              Image unavailable. Open the APOD page to view it.
            </div>
          )}
        </div>

        <div className="lg:col-span-2 p-5 sm:p-8 flex flex-col">
          {date && <div className="text-[11px] font-mono uppercase tracking-[0.18em] text-ink-muted">{date}</div>}
          <h3 className="mt-1.5 font-display text-xl sm:text-3xl font-semibold leading-tight text-ink">{title}</h3>
          <p className="mt-2.5 sm:mt-4 text-[14px] sm:text-[15px] text-ink-muted leading-relaxed flex-1">{apod.aiSummary}</p>
          <div className="mt-4 pt-3 sm:mt-6 sm:pt-4 border-t border-bg-border text-xs sm:text-sm text-ink-muted">
            Source:{" "}
            <a
              href="https://science.nasa.gov/apod/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-ink"
              style={{ color: "rgb(var(--neon-cyan))" }}
            >
              NASA Astronomy Picture of the Day
            </a>
            . Image credit is given on the APOD page.
          </div>
        </div>
      </motion.article>

      {showImage && <ImageLightbox src={apod.imageUrl} alt={title} open={open} onClose={() => setOpen(false)} />}
    </div>
  );
}
