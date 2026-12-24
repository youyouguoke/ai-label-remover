import { HeroTool, Section, Points, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { MetadataTool } from "./MetadataTool";
import { uiStringsFor } from "@/lib/ui-strings";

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
          if (section.id === "how-it-works" && section.steps) {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<p>{md(section.body)}</p>}>
                <Points ordered items={section.steps.map((s) => ({ key: s.title, title: s.title, text: s.body }))} />
              </Section>
            );
          }
          return (
            <Section
              key={section.id}
              id={section.id}
              title={section.title}
              lead={section.body ? <p>{md(section.body)}</p> : undefined}
              aside={
                section.id === "platform-labels" ? (
                  <figure className="alr-figure">
                    <table className="alr-table">
                      <thead>
                        <tr>
                          <th scope="col">Metadata block</th>
                          <th scope="col">What it carries</th>
                          <th scope="col">After the strip</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>C2PA content credentials</td>
                          <td>Machine-readable provenance, incl. “generated with AI”</td>
                          <td>Cut</td>
                        </tr>
                        <tr>
                          <td>XMP</td>
                          <td>Where the AI info tag platforms read is written</td>
                          <td>Cut</td>
                        </tr>
                        <tr>
                          <td>EXIF</td>
                          <td>Camera and lens data the pixels still stand behind</td>
                          <td>Left intact — the tool never fakes it</td>
                        </tr>
                      </tbody>
                    </table>
                    {section.image ? <figcaption>{section.image.caption}</figcaption> : null}
                  </figure>
                ) : undefined
              }
            >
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
