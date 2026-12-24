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
          if (section.id === "strip-tool") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<p>{md(section.body)}</p>}>
                <p className="ss-smallprint">
                  Flagged elsewhere instead? <a href="/c2pa-checker/">Read the file&apos;s metadata first</a> in the C2PA checker.
                </p>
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
            id="verify"
            title={verifyCta.label}
            line={<p>After the strip, run the clean file through <a href="/c2pa-checker/">the C2PA checker</a> to confirm no markers remain before you post.</p>}
            action={<a className="ss-primary" href={verifyCta.href}>{verifyCta.label}</a>}
          />
        ) : null}
      </main>
      <SiteFooter config={siteConfig} />
    </div>
  );
}
