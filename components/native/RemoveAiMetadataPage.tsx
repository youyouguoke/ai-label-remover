import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";

export default function RemoveAiMetadataPage({ route, content }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));

  /** Prose sections gain a worked example or table beside the column; facts come from the page copy. */
  const stripAsides: Record<string, React.ReactNode> = {
    "what-is-ai-metadata": (
      <table>
        <thead>
          <tr><th scope="col">Block</th><th scope="col">Written by</th><th scope="col">Read by</th></tr>
        </thead>
        <tbody>
          <tr><td>C2PA / JUMBF</td><td>Generators and editors</td><td>Content-credential checks</td></tr>
          <tr><td>XMP</td><td>Generators and editors</td><td>Platform AI labels</td></tr>
          <tr><td>EXIF</td><td>Cameras and phones</td><td>Photos apps</td></tr>
          <tr><td>IPTC</td><td>Editing tools</td><td>News and caption workflows</td></tr>
        </tbody>
      </table>
    ),
    "how-to-remove": (
      <table>
        <thead>
          <tr><th scope="col">Worked example</th><th scope="col">Result</th></tr>
        </thead>
        <tbody>
          <tr><td>Before</td><td>C2PA manifest and XMP AI blocks found</td></tr>
          <tr><td>After</td><td>Neither found — the blocks are cut from the byte stream</td></tr>
          <tr><td>Pixels</td><td>Byte-identical, nothing uploads</td></tr>
        </tbody>
      </table>
    ),
    "label-vs-metadata": (
      <table>
        <thead>
          <tr><th scope="col">In the file</th><th scope="col">On the platform</th></tr>
        </thead>
        <tbody>
          <tr><td>C2PA, XMP, EXIF, IPTC — the tool cuts these</td><td>Upload-time scans and labels — no file tool reaches these</td></tr>
        </tbody>
      </table>
    ),
  };

  return (
    <div className="page page-strip">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <HeroTool
          id="tool"
          title={content.h1}
          intro={
            <>
              <p>{md(content.heroText)}</p>
              {(content.ctas ?? []).length ? (
                <p>
                  {(content.ctas ?? []).map((cta) => (
                    <a key={cta.href} className={cta.primary ? "ss-primary" : "ss-secondary"} href={cta.href}>
                      {cta.label}
                  </a>
                  ))}
                </p>
              ) : null}
            </>
          }
        >
          <MetadataTool mode="strip" id="strip-tool" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
        </HeroTool>

        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined} aside={stripAsides[section.id]}>
            {section.items?.length ? (
              <Points items={section.items.map((item) => ({ key: item.title, title: item.title, text: item.body }))} />
            ) : null}
          </Section>
        ))}

        {faq.length ? (
          <Section id="faq" title="Questions this page answers">
            <Faq items={faq} />
          </Section>
        ) : null}

        <Closing
          id="strip"
          title="Strip the metadata now"
          line={<p>Verify first with the <a href="/c2pa-checker/">C2PA checker</a>, then strip here — and read what each block in the report means before you post.</p>}
          action={<a className="ss-primary" href="#tool">Strip the metadata now</a>}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
