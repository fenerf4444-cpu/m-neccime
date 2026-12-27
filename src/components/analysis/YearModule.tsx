import React, { useMemo, useState } from 'react';
import { Printer } from 'lucide-react';
import type { LocationCoordinates } from '../../types';
import { TECHNIQUE_NAMES, buildYearMap, describeYearForAi, getYearMap, type AreaTheme } from '../../services/analysis/yearMap';
import { areaOf } from '../../services/analysis/lifeAreas';
import { HOUSE_AREA, formatDayTr } from '../../services/personalSignalEngine';
import { Facts, More, Section } from '../ReadingParts';
import { YearStrip } from './AnalysisCharts';
import { AskRow, GoOn, Lead, ModuleProps, Note, PlacePicker, Reflect, RemindButton, ShareButton, useDraft } from './shared';

const ASK: Record<AreaTheme['id'], string> = {
  love: 'Bu yıl ilişkimde beni en çok ne bekliyor, neye dikkat etmeliyim?',
  work: 'Bu yıl işte hangi tarihte adım atmalı, nerede beklemeliyim?',
  money: 'Bu yıl para konusunda neyi büyütmeli, neden kaçınmalıyım?',
  home: 'Bu yıl evde ve ailede hangi konu öne çıkıyor?',
  mind: 'Bu yıl hangi görüşme ya da eğitim işime yarar?',
  self: 'Bu yıl kendimde neyi değiştirmem iyi olur?',
  circle: 'Bu yıl çevremde kimlere yakın durmalıyım?',
};

export const YearModule: React.FC<ModuleProps & { onPrint: () => void }> = ({ input, dossier, actions, onPrint }) => {
  const [returnPlace, setReturnPlace] = useDraft<LocationCoordinates>('return-place', input, input.location);
  const moved = returnPlace.latitude !== input.location.latitude || returnPlace.longitude !== input.location.longitude;
  const map = useMemo(
    () =>
      moved
        ? buildYearMap(input, dossier, {
            returnPlace: { latitude: returnPlace.latitude, longitude: returnPlace.longitude, label: returnPlace.city },
          })
        : getYearMap(input, dossier),
    [input, dossier, moved, returnPlace]
  );
  const [month, setMonth] = useState(0);
  const themes = map.themes.slice(0, 4);
  const top = themes[0];
  const shown = map.months[month];
  const coming = map.solarReturns.find((r) => r.date >= map.from) ?? map.solarReturns.at(-1);
  const polar = input.houseSystem === 'placidus' && Math.abs(input.location.latitude) >= 66.5;

  if (!top) return <Lead kicker="12 aylık yol haritan" title="Bu yıl için belirgin bir tarih çıkmadı" />;

  const share = (t: AreaTheme) =>
    actions.onShare({
      kind: 'analysis',
      kicker: `${map.from.getFullYear() === map.to.getFullYear() ? map.to.getFullYear() : `${map.from.getFullYear()}–${map.to.getFullYear()}`} yol haritam`,
      headline: t.headline,
      body: `${t.plain} ${t.advice}`,
      footerNote: t.nextDate ? `Öne çıkan tarih: ${formatDayTr(t.nextDate, true)}` : undefined,
      sigil: dossier,
      bars: themes.slice(0, 3).map((x) => ({ label: x.label, support: x.support, effort: x.tension })),
    });

  return (
    <article className="space-y-11">
      <Lead kicker={`${formatDayTr(map.from, true)} – ${formatDayTr(map.to, true)}`} title={top.headline}>
        <strong className="text-[#FFF8E3]">Kısaca: </strong>
        {top.plain} {themes[1] && `İkinci sırada ${themes[1].label.toLocaleLowerCase('tr-TR')} var.`}
      </Lead>
      {map.timeUnknown && <Note>Doğum saatin bilinmediği için evler, yükselen, Ay ve doğum günü haritası kullanılmadı. Saatini eklersen yorum daha kişisel olur.</Note>}
      {polar && <Note>Doğum yerin kutup bölgesine yakın. Bu enlemde Placidus evleri güvenilir hesaplanamadığı için evler Porphyry yöntemiyle bulundu.</Note>}

      <Section title="Ay ay yılın">
        <YearStrip map={map} selected={month} onSelect={setMonth} />
        <div aria-live="polite" className="space-y-3">
          <h4 className="font-retro text-xl font-semibold text-[#FFF8E3]">{shown.label}</h4>
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose">{shown.text}</p>
          {shown.events.length > 0 && (
            <ul className="divide-y divide-[#D4AF37]/16">
              {shown.events.slice(0, 4).map((e) => (
                <li key={`${e.basis}|${e.date.getTime()}`} className="py-3 space-y-1">
                  <p className="text-sm font-semibold text-[#F2D680]">{formatDayTr(e.date)} · {areaOf(e.area).label}</p>
                  <p className="text-[15px] leading-relaxed text-[#E5DFD0]">{e.text}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Section>

      {themes.map((t, i) => (
        <Section key={t.id} title={t.headline}>
          <p className="text-sm text-[#B9B2A0]">{t.label} · dayanak: {t.strength}</p>
          {i > 0 && <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{t.plain}</p>}
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">{t.story}</p>
          <p className="text-[15px] leading-relaxed text-[#E5DFD0] max-w-prose"><strong className="text-[#6EE7B7]">Ne yapabilirsin? </strong>{t.advice}</p>
          <div className="flex flex-wrap gap-2.5">
            {t.nextDate && (
              <RemindButton onClick={() => actions.onRemind({ title: `Analiz · ${t.label}`, text: `${t.headline}. ${t.advice}`, date: t.nextDate! })} />
            )}
            <ShareButton onClick={() => share(t)} />
          </div>
          <div>
            <More label="Bu yorum neye dayanıyor?">
              <p>{t.balance}</p>
              <ul className="space-y-3">
                {t.evidence.map((e) => (
                  <li key={e.basis}>
                    <span className="block text-sm font-semibold text-[#F2D680]">{TECHNIQUE_NAMES[e.technique].name}</span>
                    {e.basis}
                  </li>
                ))}
              </ul>
            </More>
          </div>
          {i === 0 && <Reflect question={t.question} />}
          <AskRow question={ASK[t.id]} disabled={actions.isThinking} onAsk={() => actions.onAsk(ASK[t.id], describeYearForAi(map, [t.id]), 'future')} />
        </Section>
      ))}

      {coming && (
        <Section title="Doğum günü haritan">
          <p className="text-base leading-[1.7] text-[#EDE7D8] max-w-prose">
            Güneş {coming.date.toLocaleString('tr-TR', { dateStyle: 'long', timeStyle: 'short', timeZone: returnPlace.timeZoneId })} anında doğduğun dereceye döner.
            Yeni yaşında öne çıkan alan: <strong className="text-[#FFF8E3]">{HOUSE_AREA[coming.sunHouse]}</strong>.
            {coming.angular.length > 0 && ` Haritanın köşesinde ${[...new Set(coming.angular.map((a) => a.nameTr))].join(', ')} var, bu yüzden yıl boyunca sesi yüksek çıkar.`}
          </p>
          <PlacePicker label="Doğum gününü nerede geçireceksin?" value={returnPlace} onChange={setReturnPlace} />
          <Note>Bu harita {coming.place} için hesaplandı. Yer değişirse evler de değişir.</Note>
        </Section>
      )}

      <div>
        <More label="Bütün tarihleri tablo olarak gör">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-[#B9B2A0]"><tr><th className="py-2 pr-4 font-semibold">Tarih</th><th className="py-2 pr-4 font-semibold">Alan</th><th className="py-2 font-semibold">Dayanak</th></tr></thead>
              <tbody className="align-top divide-y divide-[#D4AF37]/16">
                {map.months.flatMap((m) => m.events).map((e) => (
                  <tr key={`${e.basis}|${e.date.getTime()}`}><td className="py-2 pr-4 whitespace-nowrap">{formatDayTr(e.date, true)}</td><td className="py-2 pr-4">{areaOf(e.area).label}</td><td className="py-2">{e.basis}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </More>
        <More label="Hangi yöntemler kullanıldı?">
          <Facts items={Object.values(TECHNIQUE_NAMES).map((t) => ({ term: t.name, text: `${t.plain}.` }))} />
          <p>Bir konu, birbirinden bağımsız hesaplar aynı yere baktığında öne alınır. Astroloji semboliktir, bilimsel kesinlik taşımaz.</p>
        </More>
      </div>
      <button type="button" onClick={onPrint} className="min-h-11 inline-flex items-center gap-2 text-[15px] font-semibold text-[#F2D680] cursor-pointer">
        <Printer className="w-4 h-4" /> PDF raporu hazırla
      </button>
      <GoOn
        items={[
          { label: 'Bu temaya kart çek', onClick: () => actions.onOpenTab('tarot') },
          { label: 'Yakın günlere bak', onClick: () => actions.onOpenTab('timeline') },
          { label: 'Yaşam döngülerin', onClick: () => actions.onOpenModule('cycles') },
        ]}
      />
    </article>
  );
};
