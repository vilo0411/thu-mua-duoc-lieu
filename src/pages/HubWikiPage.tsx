import React from "react";
import { Link } from "react-router-dom";
import { HERBS_DATA, WIKI_HUBS, isHubIndexable, useHerbDetail, useHubDetail } from "../lib/data";
import { Breadcrumb, FaqAccordion, PestList, ProcessSteps, SourceList, TechConditionCards } from "../components/ui";
import { paths } from "../lib/paths";
import { lastModified, formatVnDate } from "../lib/data/lastmod";
import { Seo, hubSeo } from "../lib/seo";
import { NotFoundPage } from "./NotFoundPage";
import type { HerbPest } from "../types";
import { ArticleFigure, Callout, HerbFactCard, ReadingProgress, SectionHeading } from "../components/article";

const GROUP_LABEL: Record<string, string> = {
  "cu-re": "nhóm củ – rễ",
  "hoa-la": "nhóm hoa – lá",
  nam: "nhóm nấm dược liệu",
  vo: "nhóm vỏ",
  than: "nhóm thân – cành",
};

/**
 * Link wheel giữa các bài kỹ thuật trồng: xếp tất cả hub thành một vòng cố định
 * (theo nhóm dược liệu rồi tên cây để liên kết cùng chủ đề), mỗi bài trỏ tới N bài
 * kế tiếp trong vòng. Cách này phân bổ link nội bộ đều, khép kín thành một wheel và
 * đảm bảo mọi bài đều nhận được liên kết vào — thay cho việc trỏ chung về vài bài tổng.
 */
const GROUP_RING_ORDER = ["cu-re", "hoa-la", "than", "vo", "nam"];
const herbGroupOf = (herbSlug: string) =>
  HERBS_DATA.find((h) => h.slug === herbSlug)?.group ?? "hoa-la";

const HUB_RING = [...WIKI_HUBS].sort((a, b) => {
  const ga = GROUP_RING_ORDER.indexOf(herbGroupOf(a.herbSlug));
  const gb = GROUP_RING_ORDER.indexOf(herbGroupOf(b.herbSlug));
  return ga - gb || a.herbName.localeCompare(b.herbName, "vi");
});

/** N bài kỹ thuật kế tiếp trong vòng (quấn vòng) làm liên kết liên quan cho một hub. */
const relatedHubs = (herbSlug: string, n = 2) => {
  const i = HUB_RING.findIndex((h) => h.herbSlug === herbSlug);
  if (i < 0) return [];
  const count = Math.min(n, HUB_RING.length - 1);
  return Array.from({ length: count }, (_, k) => HUB_RING[(i + 1 + k) % HUB_RING.length]);
};

/**
 * Lưới link từ mỗi hub cây → cụm bài "Kỹ thuật gieo trồng" nền tảng (123 → 7).
 * Bài phổ quát luôn có; bài nhân giống chọn theo `technique.propagation` của cây.
 */
const CORE_ARTICLES = [
  { id: "gia-the-la-gi", label: "Giá thể là gì? Các loại giá thể trồng dược liệu" },
  { id: "cach-tron-dat-trong-cay", label: "Cách trộn đất trồng cây dược liệu" },
  { id: "cach-bon-lot-bon-thuc", label: "Bón lót và bón thúc: cách bón & chọn phân" },
  { id: "cach-diet-co-dai", label: "Cách diệt cỏ dại cho vườn dược liệu" },
];
const SEED_ARTICLES = [
  { id: "cach-u-hat-giong", label: "Cách ủ hạt giống kích mầm nhanh" },
  { id: "cach-uom-hat-giong", label: "Cách ươm hạt giống nảy mầm đều" },
];
const CUTTING_ARTICLE = { id: "cach-giam-canh", label: "Cách giâm cành đúng kỹ thuật" };

const foundationLinksFor = (propagation: string[]) => {
  const text = propagation.join(" ").toLowerCase();
  const list = [...CORE_ARTICLES];
  if (/hạt|gieo|ươm/.test(text)) list.push(...SEED_ARTICLES);
  if (/giâm|hom|cành/.test(text)) list.push(CUTTING_ARTICLE);
  return list;
};

/** Cụm bài phòng trừ sâu bệnh generic — link từ phần "Sâu bệnh" của mọi hub (123 → 8). */
const DISEASE_ARTICLES = [
  { id: "benh-than-thu", label: "Bệnh thán thư" },
  { id: "benh-phan-trang", label: "Bệnh phấn trắng" },
  { id: "benh-dom-la", label: "Bệnh đốm lá" },
  { id: "benh-ri-sat", label: "Bệnh rỉ sắt (gỉ sắt)" },
  { id: "benh-lo-co-re-thoi-re", label: "Lở cổ rễ & thối rễ" },
  { id: "benh-moc-suong", label: "Bệnh mốc sương" },
  { id: "benh-nut-than-xi-mu", label: "Nứt thân xì mủ" },
  { id: "cach-tri-rep-sap", label: "Cách trị rệp sáp" },
];

// Bố cục blog một cột, cùng kiểu trang bài viết: không gập/mở, không sidebar.
const H2 = "font-serif text-xl md:text-2xl font-bold text-ink-soft mt-10 mb-3 scroll-mt-24";

export const HubWikiPage: React.FC<{ herbSlug: string }> = ({ herbSlug }) => {
  const herb = useHerbDetail(herbSlug);
  const hub = useHubDetail(herbSlug);
  if (!herb || !hub) return <NotFoundPage />;

  const t = herb.technique;
  // Ngày cập nhật phải hiện trên trang: Google đòi ngày trong schema khớp ngày người đọc thấy.
  const updatedIso = lastModified("wiki-hub", herbSlug);
  const updated = formatVnDate(updatedIso);

  // Gộp sâu bệnh từ dữ liệu cây (§6) và dữ liệu hub, khử trùng theo tên.
  const pestRows = [
    ...herb.pests.map((p) => ({ name: p.pestName, level: p.level, symptom: p.symptom, remedy: p.remedy })),
    ...hub.pests
      .filter((hp) => !herb.pests.some((p) => p.pestName === hp.pestName))
      .map((hp) => ({ name: hp.pestName, level: undefined as HerbPest["level"] | undefined, symptom: hp.symptoms, remedy: hp.remedy })),
  ];

  const toc = [
    { id: "sec-gioi-thieu", label: `Giới thiệu cây ${herb.name}` },
    { id: "sec-dieu-kien", label: "Điều kiện sinh thái & kỹ thuật trồng" },
    { id: "sec-cham-soc", label: "Chăm sóc theo từng giai đoạn" },
    { id: "sec-sau-benh", label: "Sâu bệnh & cách phòng trừ" },
    { id: "sec-thu-hoach", label: "Thu hoạch, sơ chế & bảo quản" },
    { id: "sec-thi-truong", label: "Bán ở đâu sau thu hoạch" },
    ...(hub.faq.length > 0 ? [{ id: "sec-faq", label: "Câu hỏi thường gặp" }] : []),
  ];

  const Section: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => {
    const label = toc.find((x) => x.id === id)?.label ?? "";
    return (
      <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
        <SectionHeading id={`${id}-h`} text={`${toc.findIndex((x) => x.id === id) + 1}. ${label}`} />
        {children}
      </section>
    );
  };

  return (
    // <article>: cẩm nang kỹ thuật của một cây là một tài liệu độc lập.
    <article className="max-w-3xl mx-auto animate-fade-in">
      <Seo {...hubSeo(hub, herb)} noindex={!isHubIndexable(hub.herbSlug)} />
      <ReadingProgress />
      <Breadcrumb items={[
        { label: "Trang chủ", href: paths.home() },
        { label: "Kiến thức", href: paths.knowledge() },
        { label: `Kỹ thuật trồng ${herb.name}` },
      ]} />

      <header className="mt-6 mb-6 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-terracotta">Kỹ thuật trồng</p>
        <h1 className="font-serif text-3xl md:text-4xl font-extrabold text-ink-soft leading-tight tracking-tight">{hub.title}</h1>
        {/* Ngày cập nhật hiển thị để khớp `dateModified` trong JSON-LD. */}
        {updated && (
          <p className="text-sm text-gray-500 font-sans">
            Cập nhật <time dateTime={updatedIso}>{updated}</time>
          </p>
        )}
      </header>

      <ArticleFigure
        src={herb.image}
        alt={`Cây ${herb.name} (${herb.scientificName}) — kỹ thuật trồng và chăm sóc`}
        caption={<>Cây {herb.name}{herb.scientificName && <> (<i>{herb.scientificName}</i>)</>}</>}
        eager
        className="!mt-0"
      />

      <div className="text-[17px] text-ink leading-relaxed font-sans [&_p]:mb-4">
        {/* .seo-answer: đoạn trả lời trực tiếp câu hỏi chính của trang. */}
        <p className="seo-answer text-lg text-gray-700">{hub.intro}</p>

        <details className="my-6 border-y border-line py-3 text-sm">
          <summary className="cursor-pointer font-semibold text-ink-soft">Nội dung bài viết</summary>
          <ol className="mt-3 ml-5 list-decimal space-y-1.5">
            {toc.map((x) => (
              <li key={x.id}>
                <a href={`#${x.id}`} className="text-gray-700 hover:text-terracotta hover:underline">{x.label}</a>
              </li>
            ))}
          </ol>
        </details>

        <Section id="sec-gioi-thieu">
          <HerbFactCard herb={herb} />
          <p>{herb.bioCharacteristics}</p>
          <p>
            Thuộc {GROUP_LABEL[herb.group] ?? "nhóm dược liệu"}, {herb.name} ({herb.scientificName}
            {herb.otherNames.length > 0 ? `; còn gọi là ${herb.otherNames.join(", ")}` : ""}) có giá trị sử dụng
            đa dạng: {herb.usageValue}
          </p>
        </Section>

        <Section id="sec-dieu-kien">
          <p>Các thông số canh tác chính để {herb.name} cho năng suất và hoạt chất tốt:</p>
          <TechConditionCards technique={t} />
          <p className="mt-4">
            Kiến thức nền nên nắm trước khi trồng:{" "}
            {foundationLinksFor(t.propagation).map((a, i, arr) => (
              <React.Fragment key={a.id}>
                <Link to={paths.article(a.id)} className="text-terracotta hover:underline">{a.label}</Link>
                {i < arr.length - 1 ? ", " : "."}
              </React.Fragment>
            ))}
          </p>
        </Section>

        <Section id="sec-cham-soc">
          <p>Từ giống đến thu hoạch, mỗi giai đoạn có tiêu chí kỹ thuật riêng, ưu tiên cách làm hữu cơ, không tồn dư hoá chất:</p>
          <ProcessSteps steps={hub.standards} />
        </Section>

        <Section id="sec-sau-benh">
          <Callout variant="tip" title="Nguyên tắc">
            <p>Ưu tiên biện pháp sinh học, hạn chế thuốc bảo vệ thực vật hoá học để giữ dược tính sạch.</p>
          </Callout>
          <PestList pests={pestRows.map((p) => ({ pestName: p.name, level: p.level, symptom: p.symptom, remedy: p.remedy }))} />
          <p className="mt-4">
            Xem thêm:{" "}
            {DISEASE_ARTICLES.map((a, i, arr) => (
              <React.Fragment key={a.id}>
                <Link to={paths.article(a.id)} className="text-terracotta hover:underline">{a.label}</Link>
                {i < arr.length - 1 ? ", " : "."}
              </React.Fragment>
            ))}
          </p>
        </Section>

        <Section id="sec-thu-hoach">
          <p>
            Cây {herb.name} cho thu hoạch sau <strong>{t.harvestTime}</strong>, năng suất tham khảo{" "}
            <strong>{t.yield}</strong>. Thu đúng độ tuổi giúp hàm lượng hoạt chất đạt đỉnh và giữ giá bán tốt.
          </p>
          <p>Để lô hàng đạt chuẩn nhập kho, cần lưu ý khi sơ chế và bảo quản:</p>
          <ul className="list-disc ml-5 space-y-1.5 mb-4">
            {herb.standards.map((std, idx) => <li key={idx}>{std}</li>)}
          </ul>
        </Section>

        <Section id="sec-thi-truong">
          <Callout variant="note" title={`Bán ${herb.name} ở đâu?`}>
            <p>
              Sau thu hoạch, {herb.name} cần được sơ chế và sấy đạt độ ẩm chuẩn trước khi giao cho đầu mối. Bảng giá phân loại,
              cách nhận biết hàng đạt và các kênh tiêu thụ có ở{" "}
              <Link to={paths.herb(herb.slug)} className="text-terracotta font-semibold hover:underline">
                trang giá thu mua {herb.name}
              </Link>.
            </p>
          </Callout>
        </Section>

        {hub.faq.length > 0 && (
          <Section id="sec-faq">
            <FaqAccordion items={hub.faq} />
          </Section>
        )}

        <footer className="mt-10 pt-6 border-t border-line">
          <SourceList sources={hub.sources} />
        </footer>
      </div>

      {/* Link wheel — liên kết vòng tới các bài kỹ thuật trồng khác. */}
      <nav aria-labelledby="lien-quan-h" className="mt-12 pt-6 border-t border-line">
        <h2 id="lien-quan-h" className="font-serif text-lg font-bold text-ink-soft mb-3">Đọc thêm</h2>
        <ul className="space-y-2 list-none p-0 m-0">
          {relatedHubs(herb.slug).map((rel) => (
            <li key={rel.id}>
              <Link to={paths.hubWiki(rel.herbSlug)} className="text-ink-soft hover:text-terracotta hover:underline">
                {rel.title}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </article>
  );
};
