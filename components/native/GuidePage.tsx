import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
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
            {table.columns.map((column) => <th key={column} scope="col">{column}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, index) => (
            <tr key={index}>
              {row.cells.map((cell, index) => <td key={index}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Shared article page for keyword guide routes: the site's own hero, sections,
// FAQ and closing, with the route's CTAs placed in the hero where the reader
// lands. No tool of its own — it points at the tools that do the work.
export default function GuidePage({ route, content }: NativeRouteProps) {
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  const ctas = content.ctas ?? [];

  return (
    <div className="page page-guide">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <Section
          id="top"
          level={1}
          title={content.h1}
          lead={md(content.heroText)}
        >
          {ctas.length ? (
            <p>
              {ctas.map((cta) => (
                <a key={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"} href={cta.href}>
                  {cta.label}
                </a>
              ))}
            </p>
          ) : null}
        </Section>

        {(content.sections ?? []).map((section) => {
          if (section.table) {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined}>
                <DataTable table={section.table} />
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined}>
              {section.items?.length ? (
                <Points items={section.items.map((item) => ({ key: item.title, title: item.title, text: item.body }))} />
              ) : null}
            </Section>
          );
        })}

        {faq.length ? (
          <Section id="faq" title="Questions this page answers">
            <Faq items={faq} />
          </Section>
        ) : null}

        {ctas.length ? (
          <Closing
            id="next-step"
            title={ctas[0].label}
            line={<p>{md("Everything on this page happens in your browser: no upload, no account, and the pixels of your file never change.")}</p>}
            action={<a className="ss-primary" href={ctas[0].href}>{ctas[0].label}</a>}
          />
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
