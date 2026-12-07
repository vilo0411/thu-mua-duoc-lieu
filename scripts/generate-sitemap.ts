/**
 * Sinh sitemap tại build time (PRD §8.4). Chạy ở bước postbuild → ghi các file
 * sitemap-*.xml vào dist/.
 *
 * URL dùng origin canonical trong content/site.json (ghi đè bằng env SITE_URL nếu
 * cần cho từng môi trường deploy). Chỉ sinh combo cây × vùng CÓ THỰC — dựa trên
 * mảng regions của từng cây (PRD §11.2).
 */
import { readFileSync, readdirSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { collectRoutes } from "./lib/routes";
import { isHubIndexable } from "../src/lib/data/indexPolicy";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = join(ROOT, "content");
const DIST = join(ROOT, "dist");

const site = JSON.parse(readFileSync(join(CONTENT, "site.json"), "utf8"));
const ORIGIN = (process.env.SITE_URL || site.siteUrl).replace(/\/$/, "");

const routes = collectRoutes();

const today = new Date().toISOString().slice(0, 10);

/**
 * Ngày sửa thật của từng trang, do scripts/generate-lastmod.ts sinh từ lịch sử git.
 * Trước đây mọi URL đều mang ngày build — khiến toàn site trông như vừa đổi sau mỗi
 * lần deploy, làm loãng tín hiệu "nội dung mới" mà lastmod vốn dùng để phát đi.
 */
const lastmodPath = join(CONTENT, "lastmod.json");
const LASTMOD: Record<string, string> = existsSync(lastmodPath)
  ? JSON.parse(readFileSync(lastmodPath, "utf8"))
  : {};

/** Suy khoá lastmod từ path URL; trang tĩnh dùng mốc chung của site. */
function lastmodFor(path: string): string {
  const herb = path.match(/^\/thu-mua-duoc-lieu\/([^/]+)$/);
  if (herb) return LASTMOD[`cay/${herb[1]}`] ?? today;
  const hub = path.match(/^\/kien-thuc\/ky-thuat-trong-(.+)$/);
  if (hub) return LASTMOD[`wiki-hub/${hub[1]}`] ?? today;
  const article = path.match(/^\/kien-thuc\/(.+)$/);
  if (article) return LASTMOD[`wiki/${article[1]}`] ?? today;
  return LASTMOD._site ?? today;
}

function url(path: string): string {
  const clean = path === "/" ? "/" : `/${path.replace(/^\//, "").replace(/\/$/, "")}`;
  return `${ORIGIN}${clean === "/" ? "/" : clean}`;
}

function urlset(paths: string[]): string {
  const items = paths
    .map((p) => `  <url>\n    <loc>${url(p)}</loc>\n    <lastmod>${lastmodFor(p)}</lastmod>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

const moneyPaths = routes.money;
// Hub bị noindex (src/lib/data/indexPolicy.ts) không đưa vào sitemap: sitemap chỉ
// nên chứa URL muốn Google index, lệch nhau thì Search Console báo lỗi.
// Nhận diện hub theo content/wiki-hub (không theo dáng URL: bài wiki
// "ky-thuat-trong-cay-duoc-lieu" trùng tiền tố nhưng không phải hub).
const noindexHubPaths = new Set(
  readdirSync(join(CONTENT, "wiki-hub"))
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(CONTENT, "wiki-hub", f), "utf8")).herbSlug as string)
    .filter((slug) => !isHubIndexable(slug))
    .map((slug) => `/kien-thuc/ky-thuat-trong-${slug}`),
);
const wikiPaths = routes.wiki.filter((p) => !noindexHubPaths.has(p));
const staticPaths = routes.static;

if (!existsSync(DIST)) mkdirSync(DIST, { recursive: true });

writeFileSync(join(DIST, "sitemap-money.xml"), urlset(moneyPaths));
writeFileSync(join(DIST, "sitemap-wiki.xml"), urlset(wikiPaths));
writeFileSync(join(DIST, "sitemap-static.xml"), urlset(staticPaths));

const index = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <sitemap><loc>${ORIGIN}/sitemap-static.xml</loc><lastmod>${today}</lastmod></sitemap>
  <sitemap><loc>${ORIGIN}/sitemap-money.xml</loc><lastmod>${today}</lastmod></sitemap>
  <sitemap><loc>${ORIGIN}/sitemap-wiki.xml</loc><lastmod>${today}</lastmod></sitemap>
</sitemapindex>
`;
writeFileSync(join(DIST, "sitemap-index.xml"), index);

const total = moneyPaths.length + wikiPaths.length + staticPaths.length;
console.log(`✓ Sitemap: ${total} URL (money ${moneyPaths.length}, wiki ${wikiPaths.length}, static ${staticPaths.length}) → dist/ với origin ${ORIGIN}`);
