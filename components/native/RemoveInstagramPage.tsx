import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";

export default function RemoveInstagramPage({ route, content }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  const verifyCta = content.ctas.find((c) => c.href === "/c2pa-checker/") ?? content.ctas[0];

  return (
    <div className="page page-tool-variant">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <HeroTool
          id="strip-tool"
          title={content.h1}
          intro={<p>{md(content.heroText)}</p>}
        >
          <MetadataTool mode="strip" id="instagram-strip" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
        </HeroTool>

        {(content.sections ?? []).map((section) => {
          if (section.id === "strip-your-file") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<p>{md(section.body)}</p>}>
                <p className="ss-smallprint">
                  Flagged elsewhere instead? <a href="/c2pa-checker/">Read the file&apos;s metadata first</a> in the C2PA checker.
                </p>
              </Section>
            );
          }
          if (section.id === "why-the-label-attaches") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<p>{md(section.body)}</p>}
                aside={
                  <table className="alr-table">
                    <thead><tr><th scope="col">Metadata block</th><th scope="col">What Instagram reads from it</th></tr></thead>
                    <tbody>
                      <tr><td>C2PA / JUMBF</td><td>Content credentials naming the AI generator</td></tr>
                      <tr><td>XMP</td><td>Generator and edit history tags</td></tr>
                      <tr><td>EXIF</td><td>Software and camera software strings</td></tr>
                    </tbody>
                  </table>
                }>
                {null}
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

        {verifyCta ? (
          <Closing
            id="download-clean"
            title={verifyCta.label}
            line={<p>Your clean file is downloaded and verified — the last step is posting it fresh on Instagram.</p>}
            action={<a className="ss-primary" href={verifyCta.href}>{verifyCta.label}</a>}
          />
        ) : null}
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
