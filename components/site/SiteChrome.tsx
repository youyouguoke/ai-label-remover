import { Brand, Header, Footer } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";

const BRAND = "AI Label Remover";

type ChromeProps = { path?: string };

function NavLinks({ path }: { path?: string }) {
  return (
    <>
      {siteConfig.nav.map((item) =>
        item.href === "/" ? null : (
        <a
          key={item.href}
          href={item.href}
          aria-current={
            path && (path === item.href || (item.href !== "/" && path.startsWith(item.href)))
              ? "page"
              : undefined
          }
        >
          {item.label}
        </a>
      ))}
    </>
  );
}

export function SiteHeader({ path }: ChromeProps) {
  return (
    <Header
      brand={<Brand name={BRAND} logo="/brand/logo.svg" />}
      links={<NavLinks path={path} />}
      menuLabel="Menu"
    />
  );
}

export function SiteFooter() {
  return (
    <Footer
      smallprint={<p>{siteConfig.footerNote}</p>}
    >
      {(siteConfig.footerGroups ?? []).map((group) => (
        <div key={group.title}>
          <h3>{group.title}</h3>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </Footer>
  );
}
