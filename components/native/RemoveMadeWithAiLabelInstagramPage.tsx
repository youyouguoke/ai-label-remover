import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";

// Instagram-specific strip page: the metadata removal tool lives on this page
// so the visitor strips the made-with-AI signal on the spot, before posting,
// with the Instagram order of steps around it.

/** Worked examples and tables beside the prose, all facts from this page's own copy. */
const labelAsides: Record<string, React.ReactNode> = {
  "order-of-steps": (
    <table>
      <thead>
        <tr><th scope="col">Step</th><th scope="col">Where it happens</th></tr>
      </thead>
      <tbody>
        <tr><td>Strip the AI metadata blocks</td><td>Here, in your browser</td></tr>
        <tr><td>Post the cleaned file</td><td>Instagram</td></tr>
        <tr><td>Label decision on upload</td><td>Instagram's own scan</td></tr>
      </tbody>
    </table>
  ),
  "how-the-label-attaches": (
    <table>
      <thead>
        <tr><th scope="col">Signal</th><th scope="col">Where it lives</th><th scope="col">The tool</th></tr>
      </thead>
      <tbody>
        <tr><td>C2PA content credentials</td><td>JUMBF box in the file bytes</td><td>Cut</td></tr>
        <tr><td>XMP AI blocks</td><td>XMP packet in the file</td><td>Cut</td></tr>
        <tr><td>EXIF / IPTC fields</td><td>App segments in the file</td><td>Cut</td></tr>
        <tr><td>Platform-side detection</td><td>Instagram's servers</td><td>Outside any file tool's reach</td></tr>
      </tbody>
    </table>
  ),
  "what-you-control": (
    <table>
      <thead>
        <tr><th scope="col">One file, four metadata families</th><th scope="col">After the tool</th></tr>
      </thead>
      <tbody>
        <tr><td>C2PA / JUMBF manifest</td><td>Cut — bytes removed</td></tr>
        <tr><td>XMP metadata</td><td>Cut — bytes removed</td></tr>
        <tr><td>EXIF metadata</td><td>Cut — bytes removed</td></tr>
        <tr><td>IPTC metadata</td><td>Cut — bytes removed</td></tr>
        <tr><td>Pixels</td><td>Byte-identical — nothing uploads</td></tr>
      </tbody>
    </table>
  ),
  "what-you-cannot-control": (
    <table>
      <thead>
        <tr><th scope="col">In the file (you control)</th><th scope="col">On the platform (you do not)</th></tr>
      </thead>
      <tbody>
        <tr><td>C2PA, XMP, EXIF, IPTC blocks the tool cuts</td><td>Upload-time scans and labels on Instagram's side</td></tr>
        <tr><td>Removed before you post, in your browser</td><td>Re-applied if the platform detects the source</td></tr>
      </tbody>
    </table>
  ),
};

export default function RemoveMadeWithAiLabelInstagramPage({ route, content }: NativeRouteProps) {
  const strings = uiStringsFor("en");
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
        <HeroTool
          id="strip-here"
          title={content.h1}
          lead={
            <p>
              <a className="ss-primary" href="#strip-here">{ctas[0]?.label}</a>
              {ctas.length > 1 ? (
                <>
                  {" "}
                  <a className="ss-secondary" href={ctas[1].href}>{ctas[1].label}</a>
                </>
              ) : null}
            </p>
          }
          intro={<p>{md(content.heroText)}</p>}
        >
          <MetadataTool mode="strip" id="instagram-strip-tool" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
        </HeroTool>

        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined} aside={labelAsides[section.id]}>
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

        {ctas.length ? (
          <Closing
            id="next-step"
            title="Strip it here, then post"
            line={<p>{md("Everything on this page happens in your browser: no upload, no account, and the pixels of your file never change.")}</p>}
            action={<a className="ss-primary" href="#strip-here">{ctas[0]?.label}</a>}
          />
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
