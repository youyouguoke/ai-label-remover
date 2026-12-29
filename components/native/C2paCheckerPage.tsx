import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";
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
      {table.lastCheckedAt ? (
        <p className="ss-smallprint">Verified <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.</p>
      ) : null}
    </div>
  );
}

export default function C2paCheckerPage({ route, content }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  const readResults = content.sections.find((s) => s.id === "how-to-read-results");

  /** Prose sections gain a worked example or key-numbers table beside the column. */
  const checkerAsides: Record<string, React.ReactNode> = {
    "read-in-browser": (
      <table>
        <thead>
          <tr><th scope="col">What the report shows</th><th scope="col">What it means</th></tr>
        </thead>
        <tbody>
          <tr><td>Content credentials: present</td><td>A C2PA manifest is in the file — the tool names its generator or editor</td></tr>
          <tr><td>XMP / EXIF / IPTC: listed</td><td>These blocks are read and shown field by field</td></tr>
          <tr><td>No credentials found</td><td>Nothing was cut yet either — the file simply carries none</td></tr>
        </tbody>
      </table>
    ),
    "how-to-read-results": (
      <table>
        <thead>
          <tr><th scope="col">Worked example: one labelled photo</th><th scope="col">Report line</th></tr>
        </thead>
        <tbody>
          <tr><td>Before</td><td>Content credentials: present · XMP ai-generative-configure found</td></tr>
          <tr><td>After Remove AI metadata</td><td>Content credentials: none · XMP: absent · pixels byte-identical</td></tr>
        </tbody>
      </table>
    ),
  };


  return (
    <div className="page page-checker">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <HeroTool
          id="tool"
          title={content.h1}
          intro={<p>{md(content.heroText)}</p>}
        >
          <MetadataTool mode="inspect" id="c2pa-tool" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
        </HeroTool>

        {(content.sections ?? []).map((section) => {
          if (section.table) {
            return (
              <Section key={section.id} id={section.id} title={section.title}>
                <DataTable table={section.table} />
              </Section>
            );
          }
          if (section.id === readResults?.id && section.items) {
            return (
              <Section key={section.id} id={readResults.id} title={section.title} lead={<p>{md(section.body)}</p>} aside={checkerAsides[section.id]}>
                <Points items={section.items.map((item) => ({ key: item.title, title: item.title, text: item.body }))} />
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined} aside={checkerAsides[section.id]}>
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

        <Closing
          id="check"
          title="Check a file now"
          line={<p>Drop any JPG, PNG or WebP above and read the report in your browser — nothing uploads. Found credentials you want gone? <a href="/remove-ai-metadata/">Remove AI metadata</a> cuts those blocks from the same file, pixels untouched.</p>}
          action={<a className="ss-primary" href="#tool">Check a file now</a>}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
