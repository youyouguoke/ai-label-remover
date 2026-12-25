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
          <Section key={section.id} id={section.id} title={section.title} lead={section.body ? <p>{md(section.body)}</p> : undefined}>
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
          line={<p>Drop any JPG, PNG or WebP above and download the clean file — nothing uploads, the pixels never change.</p>}
          action={<a className="ss-primary" href="#tool">Strip the metadata now</a>}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
