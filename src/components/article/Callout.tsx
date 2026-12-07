import React from "react";
import { AlertTriangle, Info, Lightbulb } from "lucide-react";

type Variant = "tip" | "warning" | "note";

const STYLE: Record<Variant, { icon: React.ElementType; box: string; iconCls: string; label: string }> = {
  tip: { icon: Lightbulb, box: "bg-emerald-50 border-emerald-200", iconCls: "text-emerald-600", label: "Mẹo" },
  warning: { icon: AlertTriangle, box: "bg-amber-50 border-amber-200", iconCls: "text-amber-600", label: "Lưu ý" },
  note: { icon: Info, box: "bg-sky-50 border-sky-200", iconCls: "text-sky-600", label: "Ghi chú" },
};

/**
 * Hộp nhấn mạnh trong bài. Là <aside> (ý phụ bên lề), tiêu đề là <p><strong>
 * chứ không phải heading — để không chen vào dàn mục lục của bài.
 */
export const Callout: React.FC<{ variant?: Variant; title?: React.ReactNode; children: React.ReactNode }> = ({
  variant = "tip",
  title,
  children,
}) => {
  const s = STYLE[variant];
  const Icon = s.icon;
  return (
    <aside className={`my-6 flex gap-3 rounded-lg border p-4 ${s.box}`}>
      <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${s.iconCls}`} aria-hidden="true" />
      <div className="text-[15px] leading-relaxed text-ink [&_p]:!mb-0">
        <p className="font-bold text-ink-soft !mb-1">{title ?? s.label}</p>
        {children}
      </div>
    </aside>
  );
};
