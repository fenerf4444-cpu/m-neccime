import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { BirthInput, FortuneDossier } from '../../types';
import { SITE_LABEL } from '../../config/site';
import { buildLifeCycles } from '../../services/analysis/lifeCycles';
import { TECHNIQUE_NAMES, getYearMap } from '../../services/analysis/yearMap';
import { formatLocationDisplay } from '../../services/locationService';
import { formatDayTr } from '../../services/personalSignalEngine';
import { printPage } from '../../services/platform';

/**
 * The PDF is the browser's own print output, so every Turkish letter comes out right, the
 * text can be searched, and the birth data never leaves the device.
 */
export const PrintReport: React.FC<{ input: BirthInput; dossier: FortuneDossier; onDone: () => void }> = ({ input, dossier, onDone }) => {
  const map = useMemo(() => getYearMap(input, dossier), [input, dossier]);
  const cycles = useMemo(() => buildLifeCycles(input, dossier.westernChart), [input, dossier]);
  const chart = dossier.westernChart;
  const unknown = dossier.isTimeApproximate;

  useEffect(() => {
    const title = document.title;
    document.title = `muneccime-yol-haritasi-${new Date().toISOString().slice(0, 10)}`;
    let left = false;
    const timer = setTimeout(() => {
      const done = () => {
        if (!left) onDone();
      };
      printPage().then(done, done);
    }, 60);
    return () => {
      left = true;
      clearTimeout(timer);
      document.title = title;
    };
  }, [onDone]);

  return createPortal(
    <div className="print-report" lang="tr">
      <h1>{input.name.trim().split(/\s+/)[0]} için 12 aylık yol haritası</h1>
      <p>
        {formatDayTr(map.from, true)} – {formatDayTr(map.to, true)}. Doğum: {input.birthDate.split('-').reverse().join('.')}
        {unknown ? ', saat bilinmiyor' : `, ${input.birthTime}`}, {formatLocationDisplay(input.location)}
      </p>
      <p className="small">Astroloji semboliktir, bilimsel kesinlik taşımaz. Sağlık, hukuk ve para kararlarında uzmana danış. {SITE_LABEL}</p>
      {map.themes.slice(0, 4).map((t) => (
        <section key={t.id}>
          <h2>{t.label}: {t.headline}</h2>
          <p>{t.plain}</p>
          {t.moments.map((m) => <p key={m.date.getTime()}><strong>{formatDayTr(m.date, true)}, {m.topic}:</strong> {m.what} {m.act}</p>)}
          <p><strong>Ne yapabilirsin?</strong> {t.advice}</p>
          <p><strong>Kendine sor:</strong> {t.question}</p>
          <p className="small"><strong>Dayanak ({t.strength}):</strong> {t.evidence.slice(0, 5).map((e) => `${TECHNIQUE_NAMES[e.technique].name}: ${e.basis}`).join(' · ')}</p>
        </section>
      ))}
      <section>
        <h2>Ay ay</h2>
        <table>
          <tbody>
            {map.months.map((m) => (
              <tr key={m.label}><th>{m.label}</th><td>{m.text}{m.events.length > 0 && <span className="small"> {m.events.slice(0, 3).map((e) => `${formatDayTr(e.date)}: ${e.basis}`).join(' · ')}</span>}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Yaşam döngülerin</h2>
        <table>
          <tbody>
            {cycles.cycles.filter((c) => c.state !== 'past').slice(0, 5).map((c) => (
              <tr key={c.id}><th>{c.dates[0].toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })}</th><td>{c.title}. {c.plain}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section>
        <h2>Doğum haritanın hesapları</h2>
        <table>
          <thead><tr><th>Gezegen</th><th>Burç ve derece</th><th>Ev</th><th>Hareket</th></tr></thead>
          <tbody>
            {chart.planets.filter((p) => !(unknown && p.id === 'moon')).map((p) => (
              <tr key={p.id}><td>{p.nameTr}</td><td>{p.tropicalSign.nameTr} {p.tropicalDegreeInSign}°</td><td>{unknown ? '–' : p.house}</td><td>{p.isRetrograde ? 'geri' : 'ileri'}</td></tr>
            ))}
          </tbody>
        </table>
        {!unknown && <p className="small">Yükselen {chart.ascendant.sign.nameTr} {chart.ascendant.degreeInSign}°, Tepe Noktası {chart.midheaven.sign.nameTr} {chart.midheaven.degreeInSign}°. Ev sistemi: {chart.telemetry.houseSystemLabel}.</p>}
      </section>
    </div>,
    document.body
  );
};
