/// <reference types="vite/client" />

declare module "virtual:content-index" {
  import type { ArticleSummary, HerbSummary, HubSummary } from "./lib/data/summary";
  export const herbs: HerbSummary[];
  export const hubs: HubSummary[];
  export const articles: ArticleSummary[];
  /** Khoá → tên file JSON (không đuôi) trong content/cay, content/wiki-hub, content/wiki. */
  export const files: {
    herbs: Record<string, string>;
    hubs: Record<string, string>;
    articles: Record<string, string>;
  };
}
