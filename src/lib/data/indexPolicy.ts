/**
 * Hub "Kỹ thuật trồng {cây}" nào được phép index.
 *
 * Audit 12/2026: phần lớn hub chỉ ~5% nội dung riêng (còn lại là khuôn đổi tên cây) và
 * số liệu `technique` của các cây đó có dấu hiệu sinh tự động, sai thực tế. Chỉ những
 * cây dưới đây có số liệu canh tác nhập tay, kiểm tra được → giữ index. Hub còn lại
 * vẫn hiển thị cho người đọc nhưng gắn `noindex, follow` và rời sitemap/llms.txt.
 *
 * Viết lại xong một hub bằng dữ liệu đã kiểm chứng → thêm herbSlug của nó vào đây.
 * Mặc định là KHÔNG index: hub mới phải được duyệt mới vào danh sách.
 */
export const INDEXED_HUB_HERBS: ReadonlySet<string> = new Set([
  "atiso",
  "bac-ha",
  "ca-gai-leo",
  "dinh-lang",
  "kim-ngan-hoa",
  "nam-linh-chi",
  "ha-thu-o",
  "ba-kich",
]);

export const isHubIndexable = (herbSlug: string): boolean => INDEXED_HUB_HERBS.has(herbSlug);
