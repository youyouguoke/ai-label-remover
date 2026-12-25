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
        <Section
          id="top"
          level={1}
          title={content.h1}
          lead={md(content.heroText)}
        >
          <p>
            <a className="ss-primary" href="#strip-here">{ctas[0]?.label}</a>
            {ctas.length > 1 ? (
              <>
                {" "}
                <a className="ss-secondary" href={ctas[1].href}>{ctas[1].label}</a>
              </>
            ) : null}
          </p>
        </Section>

        <HeroTool
          id="strip-here"
          title="Strip the label on this page"
          intro={<p>Drop the file you are about to post. The made-with-AI metadata signal comes off right here, in your browser — then post the clean copy.</p>}
        >
          <MetadataTool mode="strip" id="instagram-strip-tool" strings={strings} sampleHref="/samples/labeled-photo.jpg" />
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
