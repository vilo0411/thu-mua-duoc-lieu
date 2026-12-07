import React from "react";
import type { HerbalMedicine } from "../../types";

const GROUP_LABEL: Record<string, string> = {
  "cu-re": "Củ – rễ",
  "hoa-la": "Hoa – lá",
  nam: "Nấm dược liệu",
  vo: "Vỏ",
  than: "Thân – cành",
};

/**
 * Thẻ "thông tin nhanh" về cây: chỉ dùng trường định danh (tên, tên khoa học, tên khác,
 * nhóm) — KHÔNG dùng `technique` vì phần lớn số liệu canh tác chưa kiểm chứng.
 */
export const HerbFactCard: React.FC<{ herb: HerbalMedicine }> = ({ herb }) => {
  const rows: [string, React.ReactNode][] = [
    ["Tên gọi", herb.name],
    ...(herb.scientificName ? [["Tên khoa học", <i>{herb.scientificName}</i>] as [string, React.ReactNode]] : []),
    ...(herb.otherNames.length > 0 ? [["Tên khác", herb.otherNames.join(", ")] as [string, React.ReactNode]] : []),
    ["Nhóm dược liệu", GROUP_LABEL[herb.group] ?? "—"],
  ];
  return (
    <aside className="my-6 rounded-lg border border-line bg-paper-2 p-4 md:p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-terracotta !mb-3">Thông tin nhanh</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
        {rows.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="text-gray-500">{k}</dt>
            <dd className="text-ink-soft font-semibold m-0">{v}</dd>
          </React.Fragment>
        ))}
      </dl>
    </aside>
  );
};
