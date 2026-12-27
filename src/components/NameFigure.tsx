import React from 'react';
import type { NameNumbers } from '../services/numerologyEngine';

const LABEL = { given: 'Ad', surname: 'Soyad' };

/** The name letter by letter: the value of each, what every word comes to, and the sum of the words. */
export const NameFigure: React.FC<{ name: NameNumbers; result: number }> = ({ name, result }) => (
  <figure className="space-y-5">
    {name.words.map((word, w) => {
      const text = word.letters.map((l) => l.ch).join('');
      return (
        <div key={w} className="space-y-2">
          <div className="flex items-end justify-between gap-4">
            <p className="text-sm font-semibold text-[#F2D680]">
              {name.isSplitKnown || name.words.length === 1 ? LABEL[word.role] : `${w + 1}. kelime`}
            </p>
            <p className="text-sm text-[#B9B2A0]">
              {word.sum !== word.number && `${word.sum} → `}
              <span className="font-retro text-[26px] leading-none font-semibold text-[var(--accent)]">{word.number}</span>
            </p>
          </div>
          <ul className="flex flex-wrap gap-1.5" aria-label={text}>
            {word.letters.map((l, i) => (
              <li
                key={i}
                aria-label={`${l.ch}, ${l.value}, ${l.isVowel ? 'sesli' : 'sessiz'}`}
                className={`w-9 h-13 rounded-lg flex flex-col items-center justify-center ${
                  l.isVowel ? 'bg-[#D4AF37] text-[#060A0E]' : 'bg-[#081016] text-[#F4EFE0] ring-1 ring-inset ring-[#D4AF37]/35'
                }`}
              >
                <span className="font-retro text-lg leading-tight font-semibold">{l.ch}</span>
                <span className="text-[13px] leading-tight">{l.value}</span>
              </li>
            ))}
          </ul>
        </div>
      );
    })}
    <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#D4AF37]/20 pt-3 text-[13px] text-[#B9B2A0]">
      <span className="flex gap-4">
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm bg-[#D4AF37]" />Sesli</span>
        <span className="flex items-center gap-1.5"><i className="w-2.5 h-2.5 rounded-sm ring-1 ring-inset ring-[#D4AF37]/60" />Sessiz</span>
      </span>
      <span className="text-[15px] text-[#E5DFD0]">
        {name.words.length > 1 && `${name.words.map((w) => w.number).join(' + ')} = `}
        {name.total !== result && `${name.total} → `}
        <strong className="text-[#FFF8E3]">{result}</strong>
      </span>
    </figcaption>
  </figure>
);
