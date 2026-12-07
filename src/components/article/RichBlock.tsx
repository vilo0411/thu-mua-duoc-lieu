import React from "react";
import { renderRich } from "../../lib/renderRich";
import { ArticleFigure } from "./ArticleFigure";

// Một đoạn chỉ gồm ![chú thích](/images/...) → ảnh minh hoạ có chú thích.
// Cho phép chèn ảnh vào giữa bài ngay trong content/wiki/*.json mà không đổi schema.
const IMG_RE = /^!\[([^\]]*)\]\(([^)\s]+)\)$/;

/** Render một đoạn thân bài: ảnh nếu đúng cú pháp ảnh, ngược lại là <p> có link. */
export const RichBlock: React.FC<{ text: string }> = ({ text }) => {
  const m = text.trim().match(IMG_RE);
  if (m) return <ArticleFigure src={m[2]} alt={m[1]} caption={m[1] || undefined} />;
  return <p>{renderRich(text)}</p>;
};
