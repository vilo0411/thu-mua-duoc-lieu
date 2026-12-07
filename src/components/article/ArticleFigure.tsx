import React from "react";
import { asset } from "../../lib/paths";
import { imageCredit } from "../../lib/seo/imageCredits";

/**
 * Ảnh minh hoạ trong bài: <figure> + chú thích + ghi công tác giả ảnh.
 * Ảnh mượn từ Wikimedia Commons bắt buộc ghi công theo giấy phép CC — lấy từ
 * cùng bảng credits mà JSON-LD ImageObject dùng nên hai nơi không lệch nhau.
 */
export const ArticleFigure: React.FC<{
  src: string;
  alt: string;
  caption?: React.ReactNode;
  eager?: boolean;
  className?: string;
}> = ({ src, alt, caption, eager, className = "" }) => {
  const credit = imageCredit(src);
  return (
    <figure className={`my-6 ${className}`}>
      <img
        src={asset(src)}
        alt={alt}
        className="w-full aspect-[16/9] object-cover rounded-lg bg-sand"
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
      />
      {(caption || credit?.creditText) && (
        <figcaption className="mt-2 text-sm text-gray-500 font-sans leading-snug">
          {caption}
          {credit?.creditText && (
            <span className="block text-xs text-gray-400 mt-0.5">
              Ảnh:{" "}
              {credit.acquireLicensePage ? (
                <a href={credit.acquireLicensePage} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {credit.creditText}
                </a>
              ) : (
                credit.creditText
              )}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
};
