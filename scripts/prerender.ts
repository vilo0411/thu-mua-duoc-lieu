/**
 * Prerender HTML tĩnh cho từng route (PRD §8 — crawlability).
 *
 * App là SPA render phía client: `dist/index.html` chỉ có <div id="root"></div>,
 * nên bot không chạy JS (Bing, scraper mạng xã hội, crawler LLM) thấy trang trắng,
 * còn Googlebot phải chờ hàng đợi render → index chậm. Bước này dựng một static
 * server phục vụ dist, mở từng route bằng trình duyệt thật (Puppeteer), đợi React
 * render + <Seo> bơm metadata vào <head>, rồi ghi DOM đã render ra
 * dist/<path>/index.html. Client vẫn tải bundle và hydrate như cũ.
 *
 * Chạy ở postbuild, SAU generate-sitemap. Cần `dist/` đã build xong.
 */
import express from "express";
import puppeteer from "puppeteer";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type { Server } from "node:http";
import { collectRoutes } from "./lib/routes";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(ROOT, "dist");
const PORT = Number(process.env.PRERENDER_PORT || 4183);
const CONCURRENCY = Number(process.env.PRERENDER_CONCURRENCY || 4);
const NAV_TIMEOUT = 30_000;

if (!existsSync(join(DIST, "index.html"))) {
  console.error("✗ Prerender: chưa có dist/index.html — chạy `vite build` trước.");
  process.exit(1);
}

/**
 * Gỡ mọi thẻ metadata do <Seo> quản lý khỏi template shell, để dù dist/index.html
 * đã bị prerender làm nhiễm thì SPA fallback vẫn là shell rỗng — React bơm thẻ mới
 * mà không chồng lên thẻ cũ (nguồn gốc lỗi "canonical/description defined multiple
 * times"). Gồm cả <title>: React 19 KHÔNG dedupe title tĩnh có sẵn trong HTML (chỉ
 * quản lý title do component render), nên để lại sẽ thành 2 <title> trong prerender.
 * Title tĩnh vẫn giữ trong index.html để `vite dev` (không prerender) có fallback.
 */
function sanitizeTemplate(html: string): string {
  return html
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bname=["']description["'][^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bproperty=["']og:[^"']*["'][^>]*>/gi, "")
    .replace(/<meta\b[^>]*\bname=["']twitter:[^"']*["'][^>]*>/gi, "")
    .replace(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, "");
}

/** Static server phục vụ dist với SPA fallback (URL sâu → index.html). */
function startServer(): Promise<Server> {
  // Giữ template GỐC trong bộ nhớ: prerender sẽ ghi đè dist/index.html (trang home)
  // ngay trong lúc chạy, nên không được đọc lại từ đĩa — nếu không, các route sau
  // sẽ nhận trang đã render sẵn của home (canonical/nội dung bị nhiễm) rồi mount đè
  // lên, sinh thẻ trùng. `index: false` để static không tự trả index.html đã ghi.
  //
  // Thêm một lớp phòng thủ: dist/index.html có thể ĐÃ bị prerender ghi đè từ lần
  // chạy trước (khi chạy prerender.ts đứng riêng, không qua `vite build`). Nên strip
  // sạch mọi thẻ SEO mà <Seo> sẽ tự bơm lại (canonical/description/OG/Twitter/robots/
  // JSON-LD). Nếu không, React render đè → mỗi trang có 2 canonical + 2 description.
  const template = sanitizeTemplate(readFileSync(join(DIST, "index.html"), "utf8"));
  const app = express();
  app.use(express.static(DIST, { index: false }));
  // Fallback SPA: mọi navigation → template rỗng gốc để router client dựng trang.
  app.use((_req, res) => res.type("html").send(template));
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => resolve(server));
  });
}

/**
 * Đường dẫn file output cho một route logic ("/" → dist/index.html).
 *
 * Ghi ra file PHẲNG `<path>.html` thay vì `<path>/index.html`: GitHub Pages phục
 * vụ `foo.html` ngay tại `/foo` KHÔNG redirect (clean URLs), khớp đúng canonical
 * không-slash. Nếu ghi kiểu thư-mục/index.html, request `/foo` (không slash) sẽ bị
 * 301 sang `/foo/` (directory-index) → lệch canonical. File `.html` và thư mục con
 * cùng tên (combo cây×vùng) vẫn cùng tồn tại bình thường trên filesystem.
 */
function outFile(path: string): string {
  if (path === "/") return join(DIST, "index.html");
  const clean = path.replace(/^\//, "").replace(/\/$/, "");
  return join(DIST, `${clean}.html`);
}

/** Origin canonical, dùng cho canonical tuyệt đối trong stub redirect. */
const ORIGIN = (
  process.env.SITE_URL ||
  JSON.parse(readFileSync(join(ROOT, "content", "site.json"), "utf8")).siteUrl
).replace(/\/$/, "");

/**
 * Stub HTML thay cho 301 trên host tĩnh (GitHub Pages không có 301 server thật):
 * canonical + meta refresh + robots noindex,follow trỏ về trang cây `to`. Google
 * coi meta-refresh-0 + canonical như redirect, hợp nhất tín hiệu về trang cha và
 * tránh cannibalization từ khoá cấp vùng. Là HTML độc lập (giống public/404.html),
 * KHÔNG phải SPA shell nên không đụng quy tắc "mỗi thẻ SEO đúng 1 lần" của prerender.
 */
function redirectStub(to: string): string {
  const abs = `${ORIGIN}${to}`;
  return `<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8">
<title>Đang chuyển hướng…</title>
<link rel="canonical" href="${abs}">
<meta name="robots" content="noindex, follow">
<meta http-equiv="refresh" content="0; url=${to}">
<script>location.replace(${JSON.stringify(to)})</script>
</head>
<body>Trang đã chuyển. Xem tại <a href="${to}">bài thu mua dược liệu</a>.</body>
</html>
`;
}

async function main() {
  const routes = collectRoutes().all;
  const server = await startServer();
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  let done = 0;
  const failed: string[] = [];
  const queue = [...routes];

  async function worker() {
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(NAV_TIMEOUT);
    // Chunk JS mà route tải thêm lúc chạy (nội dung cây/hub/bài tách khỏi bundle chính,
    // xem src/lib/data/detail.ts) → bake thành <link rel="modulepreload"> để trình duyệt
    // tải song song với bundle chính thay vì đợi bundle chạy xong mới biết cần tải.
    let lazyChunks: string[] = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (req.resourceType() === "script" && url.pathname.startsWith("/assets/")) lazyChunks.push(url.pathname);
    });
    for (;;) {
      const path = queue.shift();
      if (!path) break;
      lazyChunks = [];
      try {
        await page.goto(`http://localhost:${PORT}${path}`, {
          waitUntil: "networkidle0",
        });
        // Đợi React render xong: #root có nội dung VÀ <Seo> đã bơm canonical vào <head>.
        await page.waitForFunction(
          () =>
            !!document.getElementById("root")?.childElementCount &&
            !!document.head.querySelector('link[rel="canonical"]'),
          { timeout: NAV_TIMEOUT },
        );
        const html = (
          await page.evaluate((chunks: string[]) => {
            const have = new Set(
              [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>("script[src], link[rel=modulepreload]")].map(
                (el) => new URL((el as HTMLScriptElement).src || (el as HTMLLinkElement).href).pathname,
              ),
            );
            for (const href of new Set(chunks)) {
              if (have.has(href)) continue;
              const link = document.createElement("link");
              link.rel = "modulepreload";
              link.crossOrigin = "";
              link.href = href;
              document.head.appendChild(link);
            }
            // Đánh dấu thẻ SEO đã bake vào HTML tĩnh để main.tsx gỡ chúng trước khi
            // React mount. Không đánh dấu thì client render sẽ bơm thêm một bộ nữa
            // (React 19 không dedupe thẻ metadata tĩnh) → 2 canonical/description.
            const managed = [
              "title",
              'meta[name="description"]',
              'meta[name="robots"]',
              'link[rel="canonical"]',
              'meta[property^="og:"]',
              'meta[name^="twitter:"]',
              'script[type="application/ld+json"]',
            ].join(",");
            document.head
              .querySelectorAll(managed)
              .forEach((el) => el.setAttribute("data-ssg", ""));
            return "<!doctype html>\n" + document.documentElement.outerHTML;
          }, lazyChunks)
        )
          // onload="this.media='all'" đã chạy trong lúc render → media bị bake thành
          // "all" (chặn render). Trả về "print" để bảng font nạp bất đồng bộ trên trang tĩnh.
          .replace(/media="all" onload="this\.media='all'"/g, `media="print" onload="this.media='all'"`);
        const file = outFile(path);
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(file, html);
        done++;
      } catch (err) {
        failed.push(path);
        console.warn(`  ! Bỏ qua ${path}: ${(err as Error).message.split("\n")[0]}`);
      }
    }
    await page.close();
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  await browser.close();
  server.close();

  // Ghi stub redirect cho combo cây×vùng cũ (không qua Puppeteer — HTML tĩnh cố định).
  const redirects = collectRoutes().redirects;
  for (const { from, to } of redirects) {
    const file = outFile(from);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, redirectStub(to));
  }

  console.log(
    `✓ Prerender: ${done}/${routes.length} trang → dist/**/*.html` +
      ` + ${redirects.length} stub redirect cây×vùng` +
      (failed.length ? ` (lỗi ${failed.length}: ${failed.join(", ")})` : ""),
  );
  // Route lỗi = HTML rỗng cho bot → coi là thất bại build để không deploy nhầm.
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error("✗ Prerender thất bại:", err);
  process.exit(1);
});
