import { Section, Closing, Faq } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";

// Legal pages are not composed pages: one plain reader for the approved
// sections, faq and closing CTA, shared by privacy/terms/cookies/refund.
export function LegalPage({ route, content }: NativeRouteProps) {
  const faq = (content.faq ?? []).map((item) => ({
    key: item.question,
    question: item.question,
    answer: md(item.answer),
  }));
  const back = content.ctas?.[0];

  return (
    <div className="page page-legal">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main" className="ss-prose">
        <Section id="top" title={content.h1} lead={content.heroText ? <p>{md(content.heroText)}</p> : undefined} className="ss-page-head" />
        {(content.sections ?? []).map((section) => (
          <Section key={section.id} id={section.id} title={section.title}>
            <p>{md(section.body)}</p>
            {section.items?.length ? (
              <ul>
                {section.items.map((item) => (
                  <li key={item.title ?? item.body}>
                    {item.title ? <strong>{item.title}</strong> : null}
                    {item.title && item.body ? " — " : null}
                    {item.body ? md(item.body) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </Section>
        ))}
        {faq.length ? (
          <Section id="faq" title="Questions this page answers">
            <Faq items={faq} />
          </Section>
        ) : null}
        {back ? (
          <Closing
            id="back"
            title="Back to the tool"
            line={<p>The remover and the checker both run in your browser, free for a single image.</p>}
            action={<a className={back.primary ? "ss-primary" : "ss-secondary"} href={back.href}>{back.label}</a>}
          />
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}

export function makeLegalPage() {
  return function LegalRoute(props: NativeRouteProps) {
    return <LegalPage {...props} />;
  };
}
