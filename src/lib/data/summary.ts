/**
 * Kiểu của bản tóm tắt nhẹ do `virtual:content-index` sinh ra (scripts/vite-plugin-content-index.ts).
 * Danh sách, tìm kiếm, thẻ, footer… chỉ được dùng các field có ở đây. Cần nội dung
 * đầy đủ (giá chi tiết, kỹ thuật, FAQ, section…) thì dùng hook ở ./detail.
 */
import type {
  HerbalMedicine,
  HerbPriceDetail,
  HerbRegionInfo,
  HerbTechnique,
  WikiArticle,
  WikiHub,
} from "../../types";

export type HerbSummary = Pick<
  HerbalMedicine,
  | "id"
  | "slug"
  | "name"
  | "scientificName"
  | "otherNames"
  | "group"
  | "priorityLevel"
  | "priceRange"
  | "shortDesc"
  | "image"
  | "seasonCalendar"
> & {
  regions: Pick<HerbRegionInfo, "regionSlug" | "regionName">[];
  /** Chỉ phẩm cấp đầu tiên — đủ cho giá hiển thị ở thẻ danh mục. */
  prices: Pick<HerbPriceDetail, "priceRange" | "unit">[];
  technique: Pick<HerbTechnique, "harvestTime">;
};

export type HubSummary = Pick<WikiHub, "id" | "slug" | "herbSlug" | "herbName" | "title">;

export type ArticleSummary = Pick<
  WikiArticle,
  "id" | "slug" | "title" | "category" | "author" | "readTime" | "date" | "excerpt" | "image"
>;
