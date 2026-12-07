/**
 * Plugin Vite sinh module ảo `virtual:content-index`: bản TÓM TẮT nhẹ của mọi cây,
 * hub kỹ thuật và bài wiki — chỉ các field mà danh sách/tìm kiếm/thẻ cần.
 *
 * Vì sao: trước đây src/lib/data nạp TOÀN BỘ content/*.json bằng
 * `import.meta.glob({ eager: true })` → ~2 MB JSON dồn vào bundle chính, trang nào
 * cũng phải tải. Giờ bundle chính chỉ mang chỉ mục này; nội dung đầy đủ của từng
 * cây/hub/bài tách thành chunk riêng, tải lười theo route (src/lib/data/detail.ts).
 *
 * Thêm field cho bản tóm tắt: sửa hàm pick* dưới đây VÀ type *Summary ở
 * src/lib/data/summary.ts — TypeScript sẽ báo nơi nào đang dùng field chưa có.
 */
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Plugin } from "vite";

const VIRTUAL_ID = "virtual:content-index";
const RESOLVED_ID = "\0" + VIRTUAL_ID;

type Json = Record<string, any>;

const pickHerb = (h: Json) => ({
  id: h.id,
  slug: h.slug,
  name: h.name,
  scientificName: h.scientificName,
  otherNames: h.otherNames,
  group: h.group,
  priorityLevel: h.priorityLevel,
  priceRange: h.priceRange,
  shortDesc: h.shortDesc,
  image: h.image,
  seasonCalendar: h.seasonCalendar,
  regions: (h.regions ?? []).map((r: Json) => ({ regionSlug: r.regionSlug, regionName: r.regionName })),
  prices: (h.prices ?? []).slice(0, 1).map((p: Json) => ({ priceRange: p.priceRange, unit: p.unit })),
  technique: { harvestTime: h.technique?.harvestTime },
});

const pickHub = (h: Json) => ({
  id: h.id,
  slug: h.slug,
  herbSlug: h.herbSlug,
  herbName: h.herbName,
  title: h.title,
  // Không mang `intro` (~30 KB cho 123 hub): thẻ hub hiển thị shortDesc của cây.
});

const pickArticle = (a: Json) => ({
  id: a.id,
  slug: a.slug,
  title: a.title,
  category: a.category,
  author: a.author,
  readTime: a.readTime,
  date: a.date,
  excerpt: a.excerpt,
  image: a.image,
});

const fileMap = (items: { file: string; data: Json }[], key: string) =>
  Object.fromEntries(items.map((x) => [x.data[key], basename(x.file, ".json")]));

export function contentIndexPlugin(contentDir: string): Plugin {
  const dirs = { herbs: "cay", hubs: "wiki-hub", articles: "wiki" } as const;

  const readDir = (dir: string) =>
    readdirSync(join(contentDir, dir))
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => ({ file: join(contentDir, dir, f), data: JSON.parse(readFileSync(join(contentDir, dir, f), "utf8")) }));

  return {
    name: "content-index",
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return;
      const herbs = readDir(dirs.herbs);
      const hubs = readDir(dirs.hubs);
      const articles = readDir(dirs.articles);
      // Theo dõi file để `vite dev` tự dựng lại chỉ mục khi sửa content.
      for (const { file } of [...herbs, ...hubs, ...articles]) this.addWatchFile(file);
      return [
        `export const herbs = ${JSON.stringify(herbs.map((x) => pickHerb(x.data)))};`,
        `export const hubs = ${JSON.stringify(hubs.map((x) => pickHub(x.data)))};`,
        `export const articles = ${JSON.stringify(articles.map((x) => pickArticle(x.data)))};`,
        // Khoá (slug cây / herbSlug của hub / id bài) → tên file, vì tên file không luôn
        // trùng khoá (vd content/cay/actiso.json mang slug "atiso").
        `export const files = ${JSON.stringify({
          herbs: fileMap(herbs, "slug"),
          hubs: fileMap(hubs, "herbSlug"),
          articles: fileMap(articles, "id"),
        })};`,
      ].join("\n");
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(contentDir) || !file.endsWith(".json")) return;
      const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
      if (mod) server.moduleGraph.invalidateModule(mod);
    },
  };
}
