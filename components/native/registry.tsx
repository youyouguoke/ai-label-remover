import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import C2paCheckerPage from "./C2paCheckerPage";
import ContactPage from "./ContactPage";
import { LegalPage } from "./LegalPage";
import PricingPage from "./PricingPage";
import RemoveAiMetadataPage from "./RemoveAiMetadataPage";
import GuidePage from "./GuidePage";
import RemoveMadeWithAiLabelInstagramPage from "./RemoveMadeWithAiLabelInstagramPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/c2pa-checker/": C2paCheckerPage,
  "/remove-ai-metadata/": RemoveAiMetadataPage,
  "/remove-made-with-ai-label-instagram/": RemoveMadeWithAiLabelInstagramPage,
  "/instagram-ai-label/": GuidePage,
  "/contact/": ContactPage,
  "/cookies/": LegalPage,
  "/pricing/": PricingPage,
  "/privacy/": LegalPage,
  "/refund/": LegalPage,
  "/terms/": LegalPage,
};

