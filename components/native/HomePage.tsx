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
            <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined}>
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
