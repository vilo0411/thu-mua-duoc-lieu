import React from "react";

const NUM_RE = /^(\d+)\.\s+/;

/**
 * Tiêu đề mục h2: tiền tố "1. " trong dữ liệu được tách ra thành huy hiệu số tròn,
 * giúp bài dài đọc lướt như các bước. Text đầy đủ vẫn nằm trong h2 (số ẩn trực quan
 * nhưng vẫn đọc được) để heading không đổi so với JSON-LD và mục lục.
 */
export const SectionHeading: React.FC<{ id: string; text: string }> = ({ id, text }) => {
  const m = text.match(NUM_RE);
  const body = m ? text.slice(m[0].length) : text;
  return (
    <h2 id={id} className="font-serif text-xl md:text-2xl font-bold text-ink-soft mt-12 mb-4 scroll-mt-24 flex items-start gap-3">
      {m && (
        <span
          aria-hidden="true"
          className="shrink-0 mt-0.5 w-8 h-8 rounded-full bg-terracotta text-white text-base font-sans font-bold flex items-center justify-center"
        >
          {m[1]}
        </span>
      )}
      <span>
        {m && <span className="sr-only">{m[1]}. </span>}
        {body}
      </span>
    </h2>
  );
};
