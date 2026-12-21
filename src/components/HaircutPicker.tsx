import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Haircut, haircuts } from './hero-3d/Hairstyles';

export function HaircutPicker({ value, onChange }: { value: Haircut; onChange: (value: Haircut) => void }) {
  const step = (delta: number) => onChange(haircuts[(haircuts.indexOf(value) + delta + haircuts.length) % haircuts.length]);
  const arrow = 'flex h-11 w-7 items-center justify-center hover:text-white';
  return (
    <div role="group" aria-label="Preview hairstyle" className="js-hero-cta mt-5 flex w-fit items-center gap-1 min-[360px]:gap-2 border-t border-[#dfc58b]/25 pt-4 text-[#edd9b3] sm:gap-3 xl:gap-4">
      <button type="button" aria-label="Previous hairstyle" className={arrow} onClick={() => step(-1)}><ChevronLeft size={17} /></button>
      {haircuts.map((cut, index) => (
        <button key={cut} type="button" aria-label={cut} aria-pressed={cut === value}
          onClick={() => onChange(cut)}
          className="size-11 shrink-0 rounded-full border border-white/30 bg-[length:300%_100%] transition-shadow sm:size-14 aria-pressed:border-[#ffe3a3] aria-pressed:shadow-[0_0_14px_#e9ad5459] aria-pressed:ring-1 aria-pressed:ring-[#f5cf85]"
          style={{ backgroundImage: 'url(/assets/hairstyles.webp)', backgroundPosition: `${index * 50}% center` }}
        />
      ))}
      <button type="button" aria-label="Next hairstyle" className={arrow} onClick={() => step(1)}><ChevronRight size={17} /></button>
      <span aria-live="polite" className="border-l border-white/25 pl-2 text-[10px] font-semibold uppercase tracking-widest sm:pl-3 sm:text-xs xl:pl-5">{value}</span>
    </div>
  );
}
