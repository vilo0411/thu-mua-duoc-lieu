import { herbs } from "virtual:content-index";
import type { HerbSummary } from "./summary";

// Bản TÓM TẮT của mọi cây (xem scripts/vite-plugin-content-index.ts). Nội dung đầy đủ
// của một cây tải lười qua useHerbDetail() ở ./detail.

// Thứ tự hiển thị chủ đích (homepage grid, catalog). Cây ngoài danh sách xếp cuối.
const DISPLAY_ORDER = [
  "dinh-lang",
  "ba-kich",
  "ha-thu-o",
  "atiso",
  "nam-linh-chi",
  "bac-ha",
  "ca-gai-leo",
  "kim-ngan-hoa",
];

export const HERBS_DATA: HerbSummary[] = [...herbs].sort((a, b) => {
    const ia = DISPLAY_ORDER.indexOf(a.slug);
    const ib = DISPLAY_ORDER.indexOf(b.slug);
    return (ia === -1 ? Infinity : ia) - (ib === -1 ? Infinity : ib);
  });

export const getHerbBySlug = (slug: string): HerbSummary | undefined =>
  HERBS_DATA.find((h) => h.slug === slug);
