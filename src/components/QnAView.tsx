import React, { useState } from 'react';
import { ASTROLOGY_QNA_DATABASE } from '../data/qnaData';
import { BookOpen, Search, ChevronDown, ChevronUp } from 'lucide-react';

export const QnAView: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(ASTROLOGY_QNA_DATABASE[0]?.id || null);

  const categories = [
    { id: 'all', name: `Tümü (${ASTROLOGY_QNA_DATABASE.length})` },
    { id: 'Evler', name: 'Evler (1..12)' },
    { id: 'Gezegenler', name: 'Gezegenler & Düğümler' },
    { id: 'Açılar', name: 'Açılar' },
    { id: 'Vedik Astroloji', name: 'Vedik & Dasa' },
    { id: 'Tarot', name: 'Tarot' },
    { id: 'Muhurta ve Ritüeller', name: 'Muhurta' },
  ];

  const filteredItems = ASTROLOGY_QNA_DATABASE.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !query ||
      item.question.toLowerCase().includes(query) ||
      item.answer.toLowerCase().includes(query) ||
      item.tags.some((t) => t.toLowerCase().includes(query));

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[#0D111A] border border-[#1E2638] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BookOpen className="w-5 h-5 text-[#D4A359] shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-100 font-cinzel">
              Astroloji & Tarot Referans Ansiklopedisi
            </h2>
            <p className="text-xs text-slate-400">
              Evler, gezegenler, açılar, Vedik ilkeler ve Tarot üzerine {ASTROLOGY_QNA_DATABASE.length} temel madde
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Örn: Sade Sati, Lagna, Kare açı..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#07090E] border border-[#1E2638] rounded-lg pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-[#D4A359]"
          />
        </div>
      </section>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === cat.id
                ? 'bg-[#D4A359] text-[#07090E]'
                : 'bg-[#0D111A] text-slate-400 hover:text-slate-100 border border-[#1E2638]'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Accordion List */}
      <div className="bg-[#0D111A] border border-[#1E2638] rounded-xl divide-y divide-[#1E2638]">
        {filteredItems.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            Aramanızla eşleşen madde bulunamadı.
          </div>
        ) : (
          filteredItems.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="w-full px-5 py-4 flex items-center justify-between text-left gap-4 hover:bg-[#121826]/60 transition-colors cursor-pointer"
                >
                  <div>
                    <span className="text-[11px] font-mono text-[#E5B869] block mb-0.5">
                      {item.category}
                    </span>
                    <h3 className="font-semibold text-slate-100 text-sm sm:text-base">
                      {item.question}
                    </h3>
                  </div>
                  <span className="text-slate-400 shrink-0">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-slate-300 leading-relaxed bg-[#090D15]/60">
                    <p className="mb-3">{item.answer}</p>
                    <div className="text-[11px] font-mono text-slate-400 pt-2 border-t border-[#1E2638]">
                      Kavramlar: {item.tags.join(' · ')}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
