import React, { useMemo, useState } from 'react';
import { BirthInput, FortuneDossier } from '../types';
import {
  ArchiveRecord,
  compareLiveStateWithArchive,
} from '../services/archiveMemoryService';
import { formatIsoDateTr } from '../services/predictionReminderService';
import { playOrbChime } from '../services/ambientAudioService';
import { hapticTick } from '../services/hapticService';
import iconArchiveImg from '../assets/optimized/nav_icon_archive.webp';
import {
  BookOpenCheck,
  Search,
  Sparkles,
  Trash2,
  GitCompareArrows,
  BellPlus,
  ChevronRight,
  RotateCcw,
} from 'lucide-react';

interface ArchiveViewProps {
  birthInput: BirthInput;
  dossier: FortuneDossier;
  records: ArchiveRecord[];
  isThinking: boolean;
  onDeleteRecord: (id: string) => void;
  onClearArchive: () => void;
  onAskOracle: (prompt: string) => void;
  onSavePredictionFromArchive: (rec: ArchiveRecord) => void;
}

type ArchiveFilter = 'all' | 'predictions' | 'tarot' | 'love';

export const ArchiveView: React.FC<ArchiveViewProps> = ({
  birthInput,
  dossier,
  records,
  isThinking,
  onDeleteRecord,
  onClearArchive,
  onAskOracle,
  onSavePredictionFromArchive,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isClearing, setIsClearing] = useState(false);
  const [filter, setFilter] = useState<ArchiveFilter>('all');

  const comparison = useMemo(
    () => compareLiveStateWithArchive(dossier, records, birthInput),
    [dossier, records, birthInput]
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    return records.filter((rec) => {
      if (filter === 'predictions' && !rec.predictionCue) return false;
      if (filter === 'tarot' && !rec.tarotCardsSummary) return false;
      if (filter === 'love' && rec.horizon !== 'love' && !rec.question.toLocaleLowerCase('tr-TR').includes('aşk')) {
        return false;
      }
      if (!q) return true;
      return (
        rec.question.toLocaleLowerCase('tr-TR').includes(q) ||
        rec.answer.toLocaleLowerCase('tr-TR').includes(q) ||
        (rec.topicLabel || '').toLocaleLowerCase('tr-TR').includes(q) ||
        (rec.predictionCue || '').toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [records, searchQuery, filter]);

  return (
    <div className="glass-panel sm:rounded-2xl overflow-hidden">
      <div className="px-3.5 sm:px-5 py-3 border-b border-[#D4AF37]/16 bg-[#071016]/70">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={iconArchiveImg}
              alt="Arşiv"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-full border border-[#D4AF37]/60 object-cover shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-retro text-base sm:text-xl font-bold text-[#F4EFE0] leading-tight truncate">
                Arşiv
              </h2>
              <p className="text-[13px] text-[#9AA2A5] truncate">
                {formatIsoDateTr(birthInput.birthDate)} · {records.length} kayıtlı tespit
              </p>
            </div>
          </div>

          {records.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (isClearing) onClearArchive();
                setIsClearing(!isClearing);
              }}
              onBlur={() => setIsClearing(false)}
              className="h-11 px-2.5 rounded-lg border border-[#D4AF37]/20 bg-[#0C161D] hover:border-[#F0B088] hover:text-[#F0B088] text-[13px] font-semibold text-[#9AA2A5] flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isClearing ? 'Hepsi silinsin mi?' : 'Temizle'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="p-3.5 sm:p-6 space-y-5">
        <div className="glass-card p-4 sm:p-5 rounded-2xl border-[#D4AF37]/38 bg-gradient-to-br from-[#D4AF37]/10 to-transparent space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="w-4 h-4 text-[#F2D680] shrink-0" />
              <span className="text-[13px] font-bold text-[#F2D680]">
                Güncel Veri × Arşiv Karşılaştırması
              </span>
            </div>
            <span className="text-[13px] font-semibold text-[#7FD6CB]">
              {dossier.numerology.personalDayTag} · {dossier.numerology.personalMonthTag}
            </span>
          </div>

          <p className="text-[13px] sm:text-sm text-[#E5DFD0] leading-relaxed">
            {comparison.continuitySummary}
          </p>

          {comparison.changesDetected.length > 0 && (
            <ul className="space-y-1 text-[13px] text-[#B9B2A0]">
              {comparison.changesDetected.map((chg, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <span className="text-[#F2D680]">•</span>
                  <span>{chg}</span>
                </li>
              ))}
            </ul>
          )}

          {records.length > 0 && (
            <button
              type="button"
              disabled={isThinking}
              onClick={() => {
                playOrbChime();
                onAskOracle(
                  'Arşivdeki önceki sorularımız ve tespitlerimizle bugünkü güncel gökyüzü ve numeroloji enerjimi karşılaştır. Değişen ne, yeni yaklaşan ne varsa tekrar etmeden açıkla.'
                );
              }}
              className="h-11 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#F2D680] text-[#060A0E] text-[13px] font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45"
            >
              <Sparkles className="w-4 h-4" />
              <span>Karşılaştır &amp; Yorum Al</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {records.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#7F878B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Arşivde ara..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#060C12] border border-[#D4AF37]/20 text-[13px] text-[#F4EFE0] placeholder-[#7F878B] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            <div className="flex overflow-x-auto no-scrollbar gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tümü' },
                  { id: 'predictions', label: 'Tahminler' },
                  { id: 'tarot', label: 'Tarot' },
                  { id: 'love', label: 'Aşk' },
                ] as { id: ArchiveFilter; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    hapticTick();
                    setFilter(f.id);
                  }}
                  className={`h-11 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                    filter === f.id
                      ? 'bg-[#D4AF37] text-[#060A0E]'
                      : 'bg-[#0C161D] text-[#9AA2A5] border border-[#D4AF37]/16'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {filteredRecords.length === 0 ? (
          <div className="glass-card p-6 rounded-2xl text-center space-y-2">
            <BookOpenCheck className="w-7 h-7 text-[#D4AF37] mx-auto" />
            <h3 className="font-retro text-base font-bold text-[#F4EFE0]">
              {records.length === 0 ? 'Arşiv Henüz Boş' : 'Eşleşen Kayıt Yok'}
            </h3>
            <p className="text-[13px] text-[#9AA2A5] max-w-md mx-auto">
              Sor sekmesinde sorduğun her soru ve verilen her tespit burada otomatik saklanır; tekrar edilmez ve güncel verilerle karşılaştırılır.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredRecords.map((rec) => (
              <article key={rec.id} className="glass-card p-4 rounded-2xl space-y-2.5">
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-[#D4AF37]/12">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold">
                      <span className="text-[#F2D680]">{rec.dateLabelTr}</span>
                      {rec.topicLabel && (
                        <>
                          <span aria-hidden="true" className="text-[#5C666B]">·</span>
                          <span className="text-[#7FD6CB]">{rec.topicLabel}</span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-[#5C666B]">·</span>
                      <span className="text-[#9AA2A5]">{rec.liveSnapshot.personalDayTag}</span>
                    </div>
                    <h3 className="font-retro text-sm sm:text-base font-bold text-[#F4EFE0] mt-1">
                      “{rec.question}”
                    </h3>
                  </div>

                  <button
                    type="button"
                    aria-label="Kaydı sil"
                    onClick={() => onDeleteRecord(rec.id)}
                    className="p-1.5 text-[#7F878B] hover:text-[#F0B088] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {rec.tarotCardsSummary && (
                  <p className="text-[13px] font-semibold text-[#F2D680]">
                    Tarot: {rec.tarotCardsSummary}
                  </p>
                )}

                <p className="text-[13px] sm:text-sm text-[#E5DFD0] leading-relaxed whitespace-pre-line">
                  {rec.answer}
                </p>

                {rec.predictionCue && (
                  <div className="p-3 rounded-xl bg-[#071117] border border-[#D4AF37]/24 flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="text-[#F4EFE0]">
                      <strong className="text-[#F2D680]">Tahmin:</strong> {rec.predictionCue}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSavePredictionFromArchive(rec)}
                      className="h-11 px-3.5 rounded-full bg-[#D4AF37]/16 border border-[#D4AF37]/35 text-[13px] font-semibold text-[#F2D680] flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <BellPlus className="w-3.5 h-3.5" />
                      <span>Hatırlatıcı</span>
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[13px] text-[#8F9699]">
                  <span>
                    {rec.liveSnapshot.moonPhaseName.split('·')[0].trim()} · {rec.liveSnapshot.personalMonthTag}
                  </span>
                  <button
                    type="button"
                    disabled={isThinking}
                    onClick={() => {
                      playOrbChime();
                      onAskOracle(
                        `Arşivdeki "${rec.question}" sorusuna verdiğin şu tespiti ("${rec.answer.slice(0, 120)}...") bugünkü güncel gökyüzü ve numerolojimle yeniden kontrol et: ne değişti?`
                      );
                    }}
                    className="font-semibold text-[#F2D680] hover:text-[#7FD6CB] flex items-center gap-1 cursor-pointer disabled:opacity-45"
                  >
                    <span>Yeniden Kontrol Et</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
