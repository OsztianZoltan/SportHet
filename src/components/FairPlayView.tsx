import React, { useState } from 'react';
import { FairPlay } from '../types';

interface FairPlayViewProps {
  fairPlayData: FairPlay[];
  onOpenModal: (className: string) => void;
  pendingChanges: Map<string, any>;
}

const FairPlayView: React.FC<FairPlayViewProps> = ({
  fairPlayData,
  onOpenModal,
  pendingChanges
}) => {
  const [search, setSearch] = useState('');

  const filtered = fairPlayData.filter(x => 
    (x.className || "").toUpperCase().includes(search.toUpperCase())
  ).sort((a, b) => {
    const pa = a.excluded ? 0 : (a.points || 0);
    const pb = b.excluded ? 0 : (b.points || 0);
    const dp = pb - pa;
    if (dp !== 0) return dp;
    return (a.className || "").localeCompare((b.className || ""), "hu", { numeric: true });
  });

  return (
    <div className="bg-white rounded-xl p-5 m-5 shadow-[0_2px_10px_rgba(0,0,0,0.05)] grow flex flex-col overflow-hidden">
      <div className="flex justify-between items-center border-b-2 border-[#f0f2f5] pb-[15px] mb-2.5 shrink-0">
        <h2 className="m-0 text-xl font-bold text-[#333]">🤝 Fair play (Admin)</h2>
        <div className="flex gap-[10px] items-center">
          <button className="btn-primary p-[8px_16px] rounded-md font-bold justify-center" title="Jelenleg nincs funkció">
            🔒 Fair play lezárása
          </button>
        </div>
      </div>

      <div className="flex gap-[10px] flex-wrap items-end mb-3">
        <div className="form-group m-0 flex-1 min-w-[240px]">
          <label className="block mb-1.5 font-semibold text-[13px] text-[#555] uppercase">Keresés osztályra</label>
          <input 
            type="text" 
            className="w-full p-2.5 border border-[#ccc] rounded-md text-[14px]"
            placeholder="pl. IX.C"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="ml-auto text-[13px] text-[#666]">
          Mentetlen változások: <b className="font-bold">{pendingChanges.size}</b>
        </div>
      </div>

      <div className="overflow-auto border border-[#ddd] rounded-lg bg-white">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 bg-[#f8f9fa] border-b border-[#eee] z-[5]">
            <tr>
              <th className="text-left p-[12px] text-[12px] text-[#666] uppercase tracking-[0.4px] w-[70px]">#</th>
              <th className="text-left p-[12px] text-[12px] text-[#666] uppercase tracking-[0.4px] w-[160px]">Osztály</th>
              <th className="text-left p-[12px] text-[12px] text-[#666] uppercase tracking-[0.4px]">Pont</th>
              <th className="text-left p-[12px] text-[12px] text-[#666] uppercase tracking-[0.4px] w-[220px]">Művelet</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-[18px] text-[#777] text-center">Nincs találat.</td>
              </tr>
            ) : (
              filtered.map((x, idx) => {
                const isPending = pendingChanges.has(x.className);
                const pointsTxt = x.excluded ? 0 : (x.points ?? 0);
                
                return (
                  <tr key={x.className} id={`fp-row-${x.className.replace('.', '_')}`} className="hover:bg-[#f8fbff] transition-colors border-t border-[#f0f0f0]">
                    <td className="p-[14px_12px] font-extrabold text-[#666]">{idx + 1}</td>
                    <td className="p-[14px_12px] font-black text-[#222]">
                      {x.className}
                      <div className="mt-1.5 flex gap-2 flex-wrap items-center">
                        {isPending && <span className="badge bg-[#fff3cd] text-[#856404] border border-[#ffeeba]">Nincs mentve</span>}
                        {x.excluded && <span className="bg-[#f8d7da] text-[#721c24] border border-[#f5c2c7] p-[3px_8px] rounded-xl text-[11px] font-extrabold">KIZÁRVA</span>}
                      </div>
                    </td>
                    <td className="p-[14px_12px] font-black text-[18px] text-[#0d6efd]">{pointsTxt}</td>
                    <td className="p-[14px_12px]">
                      <button className="btn-primary p-[8px_16px] rounded-md font-bold" onClick={() => onOpenModal(x.className)}>
                        ⚙️ Szankció / Jutalom
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default FairPlayView;
