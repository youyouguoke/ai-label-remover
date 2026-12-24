import { Section, Plans, PlanCard, Faq, Closing } from "@/components/Layout";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import type { PageTable } from "@/lib/content";

function DataTable({ table }: { table: PageTable }) {
  return (
    <div className="ss-scroll">
      <table className="ss-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col"><span className="visually-hidden">Feature</span></th>
            {table.columns.map((column) => <th key={column} scope="col">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index}>
              <th scope="row">{row.cells[0]}</th>
              {row.cells.slice(1).map((cell, index) => <td key={index}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="ss-smallprint">Limits verified <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.</p>
      ) : null}
    </div>
  );
}

const CHECKOUT_ATTRS: Record<string, string> = {
  creator: "creator",
  "creator-annual": "creator-annual",
  studio: "studio",
  "studio-annual": "studio-annual",
};

function CheckoutLink({ product, label }: { product?: string; label: string }) {
  const tier = product ? CHECKOUT_ATTRS[product] : undefined;
  if (!tier) return <a className="ss-primary" href="/pricing/">{label}</a>;
  return (
    <a
      className="ss-primary"
      href={`/api/pay/checkout?plan=${tier}`}
      data-shipsite-checkout
      data-product={tier}
      data-shipsite-cta
      data-shipsite-moment="page"
      data-shipsite-offer={tier === "creator" ? "creator-intro" : `${tier}`}
    >
      {label}
    </a>
  );
}

export default function PricingPage({ route, content }: NativeRouteProps) {
  const plans = content.sections.find((s) => s.id === "plans");
  const comparison = content.sections.find((s) => s.id === "comparison");
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  const primary = content.ctas.find((c) => c.primary) ?? content.ctas[0];

  return (
    <div className="page page-pricing">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader path={route.path} />
      <main id="main">
        <Section id="top" title={content.h1} lead={<p>{md(content.heroText)}</p>} className="ss-page-head">
          {primary ? <CheckoutLink product={primary.product} label={primary.label} /> : null}
        </Section>

        {plans ? (
          <Section id={plans.id} title={plans.title}>
            <Plans
              periods={{ month: "Monthly", year: "Yearly", label: "Billing period" }}
              defaultPeriod="month"
            >
              {[
                { billing: undefined, name: "Free", price: "$0", period: "forever", terms: "No account, no card.", features: ["Single images (JPG/PNG/WebP, up to 25 MB)", "Stripped in your browser, pixels untouched", "Before/after metadata report on every file"], action: null, featured: false },
                { billing: "month", name: "Creator", price: "$1", period: "first month, then $7/mo", terms: "Intro price for new customers, then the regular price.", features: ["Batch-strip up to 50 images in one drop", "MP4/MOV video up to 10 min / 500 MB per file", "Images up to 100 MB", "Same in-browser privacy"], action: <CheckoutLink product="creator" label="Subscribe to Creator" />, featured: true },
                { billing: "year", name: "Creator yearly", price: "$5.83", period: "per month, billed $70 yearly", terms: "Save 17% against monthly. A full year of everything in Creator.", features: ["Batch-strip up to 50 images in one drop", "MP4/MOV video up to 10 min / 500 MB per file", "Images up to 100 MB", "Same in-browser privacy"], action: <CheckoutLink product="creator-annual" label="Subscribe to Creator yearly" />, featured: false },
                { billing: "month", name: "Studio", price: "$19", period: "per month", terms: "For daily, multi-platform output.", features: ["Up to 200 images per batch", "Video up to 30 min / 1 GB per file", "Images up to 300 MB"], action: <CheckoutLink product="studio" label="Subscribe to Studio" />, featured: false },
                { billing: "year", name: "Studio yearly", price: "$15.83", period: "per month, billed $190 yearly", terms: "Save 17% against monthly. A full year of everything in Studio.", features: ["Up to 200 images per batch", "Video up to 30 min / 1 GB per file", "Images up to 300 MB"], action: <CheckoutLink product="studio-annual" label="Subscribe to Studio yearly" />, featured: false },
              ].map((plan) => (
                <PlanCard
                  key={plan.name}
                  billing={plan.billing as "month" | "year" | undefined}
                  name={plan.name}
                  price={plan.price}
                  period={plan.period}
                  terms={plan.terms}
                  features={plan.features}
                  featured={plan.featured}
                  action={plan.action ?? undefined}
                />
              ))}
            </Plans>
          </Section>
        ) : null}

        {comparison?.table ? (
          <Section id={comparison.id} title={comparison.title}>
            <p>{md(comparison.body)}</p>
            <DataTable table={comparison.table} />
          </Section>
        ) : null}

        {faq.length ? (
          <Section id="faq" title="Pricing questions">
            <Faq items={faq} />
          </Section>
        ) : null}

        <Closing
          id="start"
          title="Try it before you pay"
          line={<p>Single-image stripping is free and needs no account. A plan only starts when you clean many files at once or work with video.</p>}
          action={<a className="ss-secondary" href="/#tool">Strip a single image free</a>}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
