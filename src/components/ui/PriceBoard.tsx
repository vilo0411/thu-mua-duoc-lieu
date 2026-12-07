import React from "react";
import type { HerbPriceDetail } from "../../types";

interface PriceBoardProps {
  prices: HerbPriceDetail[];
  /** Tên cây, dùng cho câu dẫn nêu rõ đây là giá ước tính chứ không phải giá chào bán. */
  herbName?: string;
}

/**
 * Bảng giá dạng THẺ (thay cho bảng ngang phải cuộn) — tối ưu cho nhà nông &
 * người lớn tuổi đọc trên điện thoại: chữ to, giá nổi bật.
 *
 * Mỗi thẻ là <article> + <dl>: giữ nguyên bố cục thẻ nhưng mọi giá trị đều có nhãn
 * đi kèm, nên máy đọc nối được hạng ↔ giá ↔ quy cách. Trang KHÔNG phát schema
 * Product/Offer (đây là giá ước tính, không phải lời chào bán), nên markup này chính
 * là bề mặt dữ liệu giá cho công cụ tìm kiếm và trợ lý AI.
 *
 * Giá hiện CHƯA có nguồn và ngày lấy giá: không hiện nhãn xu hướng hay chữ "cập nhật"
 * cho tới khi dữ liệu có `source` + `observedAt` thật.
 */
export const PriceBoard: React.FC<PriceBoardProps> = ({ prices, herbName }) => {
  return (
    <div>
      <p className="text-[15px] text-gray-600 leading-relaxed font-sans mb-4">
        Khoảng giá{herbName ? ` ${herbName}` : ""} theo từng phân hạng dưới đây là{" "}
        <strong>số ước tính, chưa xác minh</strong> với đơn vị thu mua. Bà con chỉ nên dùng để hình dung
        và hãy hỏi giá trực tiếp trước khi bán. Đây cũng không phải giá chào bán của website.
      </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {prices.map((p) => (
          <article
            key={p.grade}
            className="bg-white border border-[#E6DDD0] rounded-2xl p-5 shadow-xs flex flex-col gap-3"
          >
            <h3 className="font-sans font-bold text-lg text-[#4F433A] leading-snug">{p.grade}</h3>

            <dl className="m-0">
              <dt className="sr-only">Khoảng giá ước tính</dt>
              <dd className="m-0 flex items-baseline gap-1.5 flex-wrap">
                <span className="font-mono font-extrabold text-2xl md:text-3xl text-[#1F7A46] tracking-tight">
                  {p.priceRange}
                </span>
                <span className="font-sans font-semibold text-base text-gray-500">đ/{p.unit}</span>
              </dd>

              <dt className="sr-only">Quy cách</dt>
              <dd className="m-0 text-[15px] text-gray-600 leading-relaxed font-sans border-t border-[#F0EAE1] pt-3 mt-3">
                {p.specification}
              </dd>
            </dl>
          </article>
        ))}
      </div>
      <p className="mt-4 text-sm text-gray-500 font-sans italic">
        Giá thực tế do hai bên thỏa thuận theo từng lô hàng.
      </p>
    </div>
  );
};
