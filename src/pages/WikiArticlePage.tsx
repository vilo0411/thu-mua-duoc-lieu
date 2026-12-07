import React from "react";
import { Link } from "react-router-dom";
import { WIKI_ARTICLES, useArticleDetail } from "../lib/data";
import { Breadcrumb, DataTable, FaqAccordion, SourceList } from "../components/ui";
import { WikiInteractiveSection } from "../components/wiki/WikiInteractiveSection";
import { paths } from "../lib/paths";
import { lastModified, formatVnDate } from "../lib/data/lastmod";
import { Seo, articleSeo, articleSectionId, toIsoDate } from "../lib/seo";
import { NotFoundPage } from "./NotFoundPage";
import { renderRich } from "../lib/renderRich";
import { ArticleFigure, Callout, ReadingProgress, RichBlock, SectionHeading } from "../components/article";

// Bố cục blog một cột: tiêu đề → meta → thân bài → FAQ → nguồn → bài khác.
// Không sidebar, không hero box — đọc như một bài viết bình thường, nhất là trên điện thoại.
const H2 = "font-serif text-xl md:text-2xl font-bold text-ink-soft mt-10 mb-3 scroll-mt-24";

export const WikiArticlePage: React.FC<{ articleId: string }> = ({ articleId }) => {
  const article = useArticleDetail(articleId);
  if (!article) return <NotFoundPage />;

  const hasFaq = (article.faq?.length ?? 0) > 0;
  // Ngày cập nhật phải hiện trên trang: Google đòi ngày trong schema khớp ngày người đọc thấy.
  const updatedIso = lastModified("wiki", article.id);
  const updated = formatVnDate(updatedIso);
  const publishedIso = toIsoDate(article.date);
  // Id neo mang nghĩa (slug hoá heading): JSON-LD `HowToStep.url` trỏ vào đúng mục.
  const toc = [
    ...article.contentSections.map((sec, idx) => ({ id: articleSectionId(sec.heading, idx), label: sec.heading.replace(/^\d+\.\s+/, "") })),
    ...(hasFaq ? [{ id: "art-faq", label: "Câu hỏi thường gặp" }] : []),
  ];
  const related = WIKI_ARTICLES.filter((a) => a.id !== article.id).slice(0, 4);

  return (
    // <article> bọc toàn bài: ranh giới "nội dung chính" cho công cụ tìm kiếm / trích dẫn AI.
    <article className="max-w-3xl mx-auto animate-fade-in">
      <Seo {...articleSeo(article)} />
      <ReadingProgress />
      <Breadcrumb items={[
        { label: "Trang chủ", href: paths.home() },
        { label: "Kiến thức", href: paths.knowledge() },
        { label: article.title },
      ]} />

      <header className="mt-6 mb-8 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-terracotta">{article.category}</p>
        <h1 className="font-serif text-3xl md:text-4xl font-extrabold text-ink-soft leading-tight tracking-tight">
          {article.title}
        </h1>
        <p className="text-sm text-gray-500 font-sans">
          <Link to={paths.about()} rel="author" className="font-semibold text-ink-soft hover:text-terracotta">
            {article.author}
          </Link>
          {" · "}
          {/* <time dateTime> lấy ISO từ cùng hàm JSON-LD dùng → ngày hiển thị và schema không lệch. */}
          {publishedIso ? <time dateTime={publishedIso}>{article.date}</time> : article.date}
          {" · "}
          {article.readTime}
          {updated && <> · Cập nhật <time dateTime={updatedIso}>{updated}</time></>}
        </p>
      </header>

      {article.image && <ArticleFigure src={article.image} alt={article.title} eager className="!mt-0" />}

      <div className="text-[17px] text-ink leading-relaxed font-sans [&_p]:mb-4">
        {/* .seo-answer: đoạn trả lời trực tiếp câu hỏi chính của trang. */}
        <p className="seo-answer text-lg text-gray-700">{article.excerpt}</p>

        {toc.length > 2 && (
          <details className="my-6 border-y border-line py-3 text-sm">
            <summary className="cursor-pointer font-semibold text-ink-soft">Nội dung bài viết</summary>
            <ol className="mt-3 ml-5 list-decimal space-y-1.5">
              {toc.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="text-gray-700 hover:text-terracotta hover:underline">{t.label}</a>
                </li>
              ))}
            </ol>
          </details>
        )}

        <WikiInteractiveSection article={article} />

        {article.contentSections.map((sec, idx) => {
          const secId = articleSectionId(sec.heading, idx);
          return (
            <section key={idx} id={secId} aria-labelledby={`${secId}-h`} className="scroll-mt-24">
              <SectionHeading id={`${secId}-h`} text={sec.heading} />
              {sec.paragraphs.map((p, pIdx) => <RichBlock key={pIdx} text={p} />)}
              {sec.highlight && <Callout variant="tip" title="Điểm chính">{renderRich(sec.highlight)}</Callout>}
            </section>
          );
        })}

        {article.standardsTable && (
          <section aria-labelledby="bang-tieu-chuan">
            <h2 id="bang-tieu-chuan" className={H2}>
              {article.standardsTableTitle ?? "Bảng tra cứu tiêu chuẩn tiêu biểu"}
            </h2>
            <DataTable
              labelledBy="bang-tieu-chuan"
              headers={article.standardsTableHeaders ?? ["Nhóm", "Tiêu chuẩn", "Ghi chú"]}
              rows={article.standardsTable.map((s) => [
                <strong className="text-ink-soft">{renderRich(s.factor)}</strong>,
                renderRich(s.standard),
                <span className="text-sm text-gray-600">{renderRich(s.notes)}</span>,
              ])}
            />
          </section>
        )}

        {/* Hộp cảnh báo bên lề (Callout là <aside>, không phải heading). */}
        {article.pitfall && (
          <Callout variant="warning" title={article.pitfall.title ?? "Sai lầm thường gặp cần tránh"}>
            <p>{renderRich(article.pitfall.body)}</p>
          </Callout>
        )}

        {/* FAQ hiển thị trên trang để khớp với JSON-LD FAQPage. */}
        {hasFaq && (
          <section id="art-faq" aria-labelledby="art-faq-h" className="scroll-mt-24">
            <h2 id="art-faq-h" className={H2}>Câu hỏi thường gặp</h2>
            <FaqAccordion items={article.faq!} renderAnswer={renderRich} />
          </section>
        )}

        <footer className="mt-10 pt-6 border-t border-line">
          <SourceList sources={article.sources} />
        </footer>
      </div>

      {/* Bài khác: điều hướng ngoài mạch bài, giữ ở dạng danh sách đơn giản. */}
      {related.length > 0 && (
        <nav aria-labelledby="art-related" className="mt-12 pt-6 border-t border-line">
          <h2 id="art-related" className="font-serif text-lg font-bold text-ink-soft mb-3">Đọc thêm</h2>
          <ul className="space-y-2 list-none p-0 m-0">
            {related.map((art) => (
              <li key={art.id}>
                <Link to={paths.article(art.id)} className="text-ink-soft hover:text-terracotta hover:underline">
                  {art.title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </article>
  );
};
