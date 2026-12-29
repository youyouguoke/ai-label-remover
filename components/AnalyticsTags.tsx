"use client";

import { useEffect } from "react";
import { siteConfig } from "../lib/site-config";

/**
 * Mounted once in the rendered body. Renders nothing. On the production build
 * only, appends each configured analytics tag to document.head. Vendor
 * bootstrap is ordinary code, never script text. Every URL in this file is a
 * vendor host named by the analytics contract; Plausible's src is read from
 * siteConfig.analyticsTags, never written as a literal.
 */
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: ((...args: unknown[]) => void) & { q?: IArguments[] };
};

function appendScript(src: string, attrs?: Record<string, string>): void {
  const el = document.createElement("script");
  el.src = src;
  el.async = true;
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  }
  document.head.appendChild(el);
}

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    if (document.getElementById("shipsite-analytics")) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;

    const mark = document.createElement("meta");
    mark.id = "shipsite-analytics";
    mark.setAttribute("data-shipsite-analytics", "");
    document.head.appendChild(mark);

    const win = window as AnalyticsWindow;
    const ga4 = typeof tags.ga4 === "string" ? tags.ga4.trim() : "";
    const clarity = typeof tags.clarity === "string" ? tags.clarity.trim() : "";
    const gtm = typeof tags.gtm === "string" ? tags.gtm.trim() : "";
    const cloudflare = typeof tags.cloudflare === "string" ? tags.cloudflare.trim() : "";
    const plausibleSrc = typeof tags.plausible?.src === "string" ? tags.plausible.src.trim() : "";
    const plausibleDomain = typeof tags.plausible?.domain === "string" ? tags.plausible.domain.trim() : "";

    if (ga4) {
      win.dataLayer = win.dataLayer || [];
      win.gtag = function gtag() {
        win.dataLayer!.push(arguments);
      };
      win.gtag("js", new Date());
      win.gtag("config", ga4);
      appendScript(`https://www.googletagmanager.com/gtag/js?id=${ga4}`);
    }

    if (clarity) {
      if (!win.clarity) {
        const clarityFn = function clarityStub() {
          (clarityFn.q = clarityFn.q || []).push(arguments);
        } as NonNullable<AnalyticsWindow["clarity"]>;
        win.clarity = clarityFn;
      }
      appendScript(`https://www.clarity.ms/tag/${clarity}`);
    }

    if (gtm) {
      win.dataLayer = win.dataLayer || [];
      win.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      appendScript(`https://www.googletagmanager.com/gtm.js?id=${gtm}`);
    }

    if (cloudflare) {
      appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
        "data-cf-beacon": JSON.stringify({ token: cloudflare }),
      });
    }

    if (plausibleSrc && plausibleDomain) {
      let ok = false;
      try {
        ok = new URL(plausibleSrc).protocol === "https:";
      } catch {
        ok = false;
      }
      if (ok) appendScript(plausibleSrc, { "data-domain": plausibleDomain, defer: "" });
    }
  }, []);

  return null;
}
