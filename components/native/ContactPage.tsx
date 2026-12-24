import { Section, Points, Closing } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { md } from "@/lib/copy";
import type { NativeRouteProps } from "./registry";
import { ContactForm } from "./ContactForm";

export default function ContactPage({ route, content }: NativeRouteProps) {
  const whatToWrite = content.sections.find((s) => s.id === "what-to-write");
  const limits = content.sections.find((s) => s.id === "limits");

  return (
    <div className="page page-contact">
      <a className="ss-skip" href="#main">Skip to content</a>
      <SiteHeader config={siteConfig} currentPath={route.path} />
      <main id="main">
        <Section id="top" title={content.h1} lead={<p>{md(content.heroText)}</p>} className="ss-page-head" />

        {whatToWrite ? (
          <Section id={whatToWrite.id} title={whatToWrite.title} lead={<p>{md(whatToWrite.body)}</p>}>
            <Points items={(whatToWrite.items ?? []).map((item) => ({ key: item.title, title: item.title, text: item.body }))} />
          </Section>
        ) : null}

        <Section id="message-form" title="Write the message">
          <ContactForm />
        </Section>

        {limits ? (
          <Section id={limits.id} title={limits.title}>
            <p>{md(limits.body)}</p>
          </Section>
        ) : null}

        <Closing
          id="back"
          title="Back to the tool"
          line={<p>The remover and the checker both run in your browser, free for a single image.</p>}
          action={<a className="ss-secondary" href="/#tool">Strip the metadata now</a>}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
