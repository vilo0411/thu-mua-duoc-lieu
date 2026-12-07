import { hubs } from "virtual:content-index";
import type { HubSummary } from "./summary";

// Bản TÓM TẮT của mọi hub kỹ thuật; nội dung đầy đủ tải lười qua useHubDetail() ở ./detail.
export const WIKI_HUBS: HubSummary[] = hubs;

export const getHubByHerbSlug = (herbSlug: string): HubSummary | undefined =>
  WIKI_HUBS.find((h) => h.herbSlug === herbSlug);

export const getHubById = (id: string): HubSummary | undefined =>
  WIKI_HUBS.find((h) => h.id === id);
