/**
 * Nội dung ĐẦY ĐỦ của một cây / hub / bài wiki — tải lười, mỗi file JSON là một chunk riêng.
 *
 * - Lần tải đầu: main.tsx gọi `preloadPath()` và chờ xong TRƯỚC khi React mount, nên
 *   HTML prerender vẫn hiển thị trong lúc chờ và trang không nháy (không fallback).
 * - Điều hướng trong app: hook `use()` promise đã cache; nếu chưa có thì component
 *   suspend tới khi chunk về (Suspense bọc <Outlet> trong Layout).
 *
 * Danh sách/thẻ/tìm kiếm KHÔNG dùng file này — dùng bản tóm tắt ở ./herbs, ./hubs, ./wiki.
 */
import { use } from "react";
import { files } from "virtual:content-index";
import type { HerbalMedicine, WikiArticle, WikiHub } from "../../types";
import { HUB_SLUG_PREFIX } from "../paths";

type Loader<T> = () => Promise<{ default: T }>;

const herbLoaders = import.meta.glob<{ default: HerbalMedicine }>("../../../content/cay/*.json");
const hubLoaders = import.meta.glob<{ default: WikiHub }>("../../../content/wiki-hub/*.json");
const articleLoaders = import.meta.glob<{ default: WikiArticle }>("../../../content/wiki/*.json");

/**
 * Promise kèm trạng thái theo đúng quy ước React đọc trong `use()` (status/value):
 * promise đã xong thì `use()` trả giá trị ngay, không suspend thêm một nhịp.
 */
type Tracked<T> = Promise<T> & { status?: "pending" | "fulfilled" | "rejected"; value?: T; reason?: unknown };

function makeStore<T>(dir: string, loaders: Record<string, Loader<T>>, fileOf: Record<string, string>) {
  const cache = new Map<string, Tracked<T | undefined>>();
  const load = (key: string): Tracked<T | undefined> => {
    let p = cache.get(key);
    if (p) return p;
    const file = fileOf[key];
    const loader = file ? loaders[`../../../content/${dir}/${file}.json`] : undefined;
    p = (loader ? loader().then((m) => m.default) : Promise.resolve(undefined)) as Tracked<T | undefined>;
    p.status = "pending";
    p.then(
      (v) => {
        p!.status = "fulfilled";
        p!.value = v;
      },
      (e) => {
        p!.status = "rejected";
        p!.reason = e;
        cache.delete(key); // lỗi mạng: cho phép thử lại ở lần render sau
      },
    );
    cache.set(key, p);
    return p;
  };
  return { load, use: (key: string) => use(load(key)) };
}

const herbStore = makeStore("cay", herbLoaders, files.herbs);
const hubStore = makeStore("wiki-hub", hubLoaders, files.hubs);
const articleStore = makeStore("wiki", articleLoaders, files.articles);

/** Nội dung đầy đủ của cây theo slug; `undefined` nếu không có cây đó. Suspend khi đang tải. */
export const useHerbDetail = (slug: string): HerbalMedicine | undefined => herbStore.use(slug);
/** Nội dung đầy đủ của hub kỹ thuật theo slug cây. Suspend khi đang tải. */
export const useHubDetail = (herbSlug: string): WikiHub | undefined => hubStore.use(herbSlug);
/** Nội dung đầy đủ của bài wiki theo id. Suspend khi đang tải. */
export const useArticleDetail = (id: string): WikiArticle | undefined => articleStore.use(id);

/**
 * Tải trước nội dung route cần (gọi trước khi mount). Giữ khớp với bảng route ở App.tsx
 * và thứ tự xét ở KienThucSlugPage (id bài thắng tiền tố hub).
 */
export function preloadPath(pathname: string): Promise<unknown> {
  const seg = pathname.replace(/\/+$/, "").split("/").filter(Boolean).map(decodeURIComponent);
  const jobs: Promise<unknown>[] = [];
  if (seg[0] === "thu-mua-duoc-lieu" && seg.length === 2) {
    jobs.push(herbStore.load(seg[1]));
  } else if (seg[0] === "kien-thuc" && seg.length === 2) {
    const slug = seg[1];
    if (files.articles[slug]) jobs.push(articleStore.load(slug));
    else if (slug.startsWith(HUB_SLUG_PREFIX)) {
      const herbSlug = slug.slice(HUB_SLUG_PREFIX.length);
      jobs.push(herbStore.load(herbSlug), hubStore.load(herbSlug));
    }
  }
  return Promise.all(jobs).catch(() => undefined);
}
