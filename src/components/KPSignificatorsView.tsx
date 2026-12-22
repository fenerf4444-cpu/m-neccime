import React from 'react';
import { KPSystemResult } from '../types';

interface KPSignificatorsViewProps {
  kp: KPSystemResult;
}

export const KPSignificatorsView: React.FC<KPSignificatorsViewProps> = ({ kp }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: 12 House Cusps Sub-Lords */}
      <section className="lg:col-span-6 bg-[#0D111A] border border-[#1E2638] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1E2638]">
          <h2 className="font-cinzel text-base font-bold text-slate-100">
            Ev Başlangıçları (Cusp Sub-Lord)
          </h2>
          <p className="text-xs text-slate-400">
            Sideral ev kesenlerinin Sign, Star ve Sub Lord yöneticileri
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090D15] text-[11px] font-mono text-slate-400 border-b border-[#1E2638]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Ev</th>
                <th className="py-2.5 px-3 font-medium text-right">Derece</th>
                <th className="py-2.5 px-3 font-medium">Burç</th>
                <th className="py-2.5 px-3 font-medium">Sign</th>
                <th className="py-2.5 px-3 font-medium">Star</th>
                <th className="py-2.5 px-3 font-medium">Sub Lord</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2638]/70 font-mono">
              {kp.cuspSubLords.map((c) => (
                <tr key={c.house} className="hover:bg-[#121826]/70">
                  <td className="py-2 px-3 font-semibold text-[#E5B869]">{c.house}. Ev</td>
                  <td className="py-2 px-3 text-right text-slate-300">{c.degree.toFixed(2)}°</td>
                  <td className="py-2 px-3 font-sans text-slate-200">{c.sign}</td>
                  <td className="py-2 px-3 text-slate-400">{c.signLord}</td>
                  <td className="py-2 px-3 text-sky-300">{c.starLord}</td>
                  <td className="py-2 px-3 font-semibold text-emerald-400">{c.subLord}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Right: 4-Level Planet Significators */}
      <section className="lg:col-span-6 bg-[#0D111A] border border-[#1E2638] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1E2638]">
          <h2 className="font-cinzel text-base font-bold text-slate-100">
            Gezegen KP Göstergeleri (A · B · C · D Seviyeleri)
          </h2>
          <p className="text-xs text-slate-400">
            A: Yıldız yöneticisinin evi · B: Bulunduğu ev · C: Yıldız yöneticisinin yönettiği · D: Kendi yönettiği
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#090D15] text-[11px] font-mono text-slate-400 border-b border-[#1E2638]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Gezegen</th>
                <th className="py-2.5 px-3 font-medium">Star / Sub</th>
                <th className="py-2.5 px-2 text-center font-medium">A</th>
                <th className="py-2.5 px-2 text-center font-medium">B</th>
                <th className="py-2.5 px-2 text-center font-medium">C</th>
                <th className="py-2.5 px-2 text-center font-medium">D</th>
                <th className="py-2.5 px-3 font-medium">Toplam Evler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2638]/70 font-mono">
              {kp.planetSignificators.map((ps) => (
                <tr key={ps.planet} className="hover:bg-[#121826]/70">
                  <td className="py-2.5 px-3 font-sans font-semibold text-slate-100 whitespace-nowrap">
                    {ps.planetTr}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="text-sky-300">{ps.starLord}</span>
                    <span className="text-slate-600"> / </span>
                    <span className="text-emerald-400">{ps.subLord}</span>
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-300">
                    {ps.levelA.length ? ps.levelA.join(',') : '-'}
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-300">
                    {ps.levelB.length ? ps.levelB.join(',') : '-'}
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-400">
                    {ps.levelC.length ? ps.levelC.join(',') : '-'}
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-400">
                    {ps.levelD.length ? ps.levelD.join(',') : '-'}
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-[#E5B869]">
                    {ps.signifyingHouses.join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
