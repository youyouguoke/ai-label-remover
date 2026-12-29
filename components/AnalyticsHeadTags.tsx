"use client";

/**
 * Loads the site's analytics tags on production builds only (never on a preview).
 * The tags are appended from an effect rather than rendered as inline script
 * JSX, so the page ships no raw HTML in its source.
 */
import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

export function AnalyticsHeadTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    const head = document.head;
    const add = (el: HTMLScriptElement) => head.appendChild(el);

    if (typeof tags.gtm === "string" && /^GTM-[A-Za-z0-9]+$/.test(tags.gtm)) {
      const w = window as unknown as { dataLayer?: unknown[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtm.js?id=${tags.gtm}`;
      add(s);
    }
    if (typeof tags.ga4 === "string" && /^G-[A-Za-z0-9]+$/.test(tags.ga4)) {
      const w = window as unknown as { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
      w.dataLayer = w.dataLayer || [];
      w.gtag = function gtag(...args: unknown[]) {
        w.dataLayer!.push(args);
      };
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${tags.ga4}`;
      add(s);
      w.gtag!("js", new Date());
      w.gtag!("config", tags.ga4);
    }
    if (typeof tags.clarity === "string" && /^[a-z0-9]{6,20}$/.test(tags.clarity)) {
      const q: unknown[] = [];
      const fn = Object.assign((...args: unknown[]) => { q.push(args); }, { q });
      (window as unknown as Record<string, unknown>).clarity = fn;
      const s = document.createElement("script");
      s.async = true;
      s.src = `https://www.clarity.ms/tag/${tags.clarity}`;
      add(s);
    }
    if (tags.plausible && typeof tags.plausible.src === "string" && typeof tags.plausible.domain === "string") {
      const s = document.createElement("script");
      s.defer = true;
      s.dataset.domain = tags.plausible.domain;
      s.src = tags.plausible.src;
      add(s);
    }
  }, []);
  return null;
}
