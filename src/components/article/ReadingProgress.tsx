import React from "react";

/** Thanh tiến độ đọc mảnh trên đỉnh màn hình — cho biết bài còn dài bao nhiêu. */
export const ReadingProgress: React.FC = () => {
  const [pct, setPct] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setPct(max > 0 ? Math.min(100, (window.scrollY / max) * 100) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div aria-hidden="true" className="fixed top-0 left-0 right-0 h-1 z-50 pointer-events-none">
      <div className="h-full bg-terracotta transition-[width] duration-100" style={{ width: `${pct}%` }} />
    </div>
  );
};
