import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";

/** Each reading section keeps its facts and gains a worked example or table beside the prose. */
const homeAsides: Record<string, React.ReactNode> = {
  "what-happens": (
    <table>
      <thead>
        <tr><th scope="col">Signal</th><th scope="col">Where it lives</th><th scope="col">What the tool does</th></tr>
      </thead>
      <tbody>
        <tr><td>C2PA manifest</td><td>JUMBF box in the file bytes</td><td>Cut, not rewritten</td></tr>
        <tr><td>XMP AI blocks</td><td>XMP packet in the file</td><td>Cut</td></tr>
        <tr><td>EXIF / IPTC fields</td><td>App segments in the file</td><td>Cut</td></tr>
        <tr><td>Platform-side signals</td><td>Instagram's own servers</td><td>Outside any file tool's reach</td></tr>
      </tbody>
    </table>
  ),
  "how-it-works": (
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
  "platform-labels": (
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

export default function HomePage({ route, content }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  return (
    <div className="page page-home">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <HeroTool
          id="tool"
          title={content.h1}
          intro={<p>{md(content.heroText)}</p>}
        >
          <MetadataTool mode="strip" id="strip-tool" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
        </HeroTool>

        {(content.sections ?? []).filter((section) => section.id !== "start").map((section) => {
          const aside = homeAsides[section.id];
          if (section.id === "how-it-works" && section.steps) {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<p>{md(section.body)}</p>} aside={aside}>
                <Points ordered items={section.steps.map((s) => ({ key: s.title, title: s.title, text: s.body }))} />
              </Section>
            );
          }
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined} aside={homeAsides[section.id]}>
              {section.image ? (
                <figure className="alr-figure">
                  <img src={section.image.src} alt={section.image.alt} loading="lazy" />
                  {section.image.caption ? <figcaption>{section.image.caption}</figcaption> : null}
                </figure>
              ) : null}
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
          id="start"
          title={content.sections?.find((s) => s.id === "start")?.title}
          line={<p>{md(content.sections?.find((s) => s.id === "start")?.body ?? "")}</p>}
          action={
            <a className="ss-primary" href="#tool">
              {content.ctas?.find((c) => c.primary)?.label ?? "Strip the metadata now"}
            </a>
          }
        />
      </main>
      <SiteFooter />
    </div>
  );
}
