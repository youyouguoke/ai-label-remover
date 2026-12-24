"use client";

import { usePathname } from "next/navigation";
import { Brand, Header, Footer } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import type { SiteConfig } from "@/lib/site-config";

type ChromeProps = { config?: SiteConfig; currentPath?: string };

function NavLinks({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  return (
    <>
      {/* config.nav is the visible header strip; the entry that only repeats the brand (href "/") is left out because the brand link is the way home. */}
      {config.nav.filter((item) => item.href !== "/").map((item) => (
        <a
          key={item.href}
          href={item.href}
          aria-current={
            currentPath && (currentPath === item.href || (item.href !== "/" && currentPath.startsWith(item.href)))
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

export function SiteHeader({ config = siteConfig, currentPath }: ChromeProps = {}) {
  const pathname = usePathname();
  const active = currentPath ?? pathname;
  return (
    <Header
      brand={
        config.brandLogo ? (
          <Brand name={config.brandName} logo={<img className="brand-logo" src={config.brandLogo} alt="" />} />
        ) : (
          <Brand name={config.brandName} />
        )
      }
      links={<NavLinks config={config} currentPath={active} />}
      menuLabel="Menu"
    />
  );
}

export function SiteFooter({ config = siteConfig }: { config?: SiteConfig } = {}) {
  return (
    <Footer
      smallprint={<p>{config.footerNote}</p>}
    >
      {(config.footerGroups ?? []).map((group) => (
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
