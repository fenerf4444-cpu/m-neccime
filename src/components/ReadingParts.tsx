import React from 'react';

/** Building blocks shared by the long reading pages, so they look and behave alike. */

export const PRIMARY =
  'min-h-12 px-5 rounded-full bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[15px] font-bold cursor-pointer disabled:opacity-40';
export const FIELD =
  'w-full h-14 px-5 rounded-full bg-[#F4EFE0]/8 text-base text-[#F4EFE0] placeholder:text-[#9AA2A5] outline-none focus:ring-2 focus:ring-[#D4AF37]';

export const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="space-y-4">
    <h3 className="font-retro text-[22px] leading-snug font-semibold text-[#F4EFE0]">{title}</h3>
    {children}
  </section>
);

export const More: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <details className="border-t border-[#D4AF37]/20 last:border-b">
    <summary className="min-h-13 py-3.5 cursor-pointer text-[15px] font-semibold text-[var(--accent)]">{label}</summary>
    <div className="pb-5 space-y-3 text-[15px] leading-relaxed text-[#D8D2C2] max-w-prose">{children}</div>
  </details>
);

export interface Fact {
  term: string;
  value?: string | number;
  text: string;
  color?: string;
}

export const Facts: React.FC<{ items: Fact[] }> = ({ items }) => (
  <dl className="divide-y divide-[#D4AF37]/16">
    {items.map((f) => (
      <div key={f.term} className="py-3.5 first:pt-0 space-y-1">
        <dt className="flex items-baseline justify-between gap-4 text-sm font-semibold" style={{ color: f.color ?? '#F2D680' }}>
          <span>{f.term}</span>
          {f.value !== undefined && <span className="text-right text-[#FFF8E3]">{f.value}</span>}
        </dt>
        <dd className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{f.text}</dd>
      </div>
    ))}
  </dl>
);
