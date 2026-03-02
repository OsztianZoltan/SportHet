import React, { useState, useEffect } from 'react';
import { Scorer } from '../types';

interface TopScorerViewProps {
  scorers: Scorer[];
  onAddScorer: (name: string, className: string) => void;
  onAdjustGoal: (id: string, delta: number) => void;
  onDeleteScorer: (id: string) => void;
  onRefresh: () => void;
  pendingChanges: Map<string, any>;
}

const TopScorerView: React.FC<TopScorerViewProps> = ({
  scorers,
  onAddScorer,
  onAdjustGoal,
  onDeleteScorer,
  onRefresh,
  pendingChanges
}) => {
  const [nameInput, setNameInput] = useState('');
  const [classInput, setClassInput] = useState('');
  const [classFilter, setClassFilter] = useState('all');

  const grades = ["IX", "X", "XI", "XII"];
  const letters = ["A", "B", "C", "D", "E", "F", "G"];
  const classOptions: string[] = [];
  grades.forEach(g => letters.forEach(l => classOptions.push(`${g}.${l}`)));

  const activeClasses = Array.from(new Set(scorers.filter(s => !s._deleted).map(s => s.className))).sort((a, b) => (a as string).localeCompare(b as string, 'hu', { numeric: true }));

  const filteredScorers = scorers.filter(s => {
    if (s._deleted) return false;
    if (classFilter === 'all') return true;
    return s.className === classFilter;
  });

  const handleAdd = () => {
    if (!nameInput.trim()) {
      alert("Add meg a játékos nevét!");
      return;
    }
    onAddScorer(nameInput.trim(), classInput);
    setNameInput('');
    setClassInput('');
  };

  return (
    <div className="bg-white rounded-xl p-5 m-5 shadow-[0_2px_10px_rgba(0,0,0,0.05)] grow flex flex-col overflow-hidden">
      <div className="flex justify-between items-center border-b-2 border-[#f0f2f5] pb-[15px] mb-5 shrink-0">
        <h2 className="m-0 text-xl font-bold text-[#333]">🏆 Gólkirály (Foci)</h2>
        <div className="flex gap-[10px] items-center">
          <button className="w-10 h-10 bg-[#e9ecef] text-[#495057] rounded-full flex items-center justify-center text-[20px] hover:bg-[#dee2e6] hover:scale-110 transition-all" onClick={onRefresh} title="Frissítés / Újrarendezés">🔄</button>
        </div>
      </div>

      {/* Add New Scorer */}
      <div className="flex gap-[10px] flex-wrap items-end mb-[15px]">
        <div className="form-group m-0 flex-1 min-w-[220px]">
          <label className="block mb-1.5 font-semibold text-[13px] text-[#555] uppercase">Játékos neve</label>
          <input 
            type="text" 
            className="w-full p-2.5 border border-[#ccc] rounded-md text-[14px]"
            placeholder="pl. Kiss Ádám"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
          />
        </div>
        <div className="form-group m-0 w-[180px]">
          <label className="block mb-1.5 font-semibold text-[13px] text-[#555] uppercase">Osztály</label>
          <select 
            className="w-full p-2.5 border border-[#ccc] rounded-md text-[14px] bg-white"
            value={classInput}
            onChange={(e) => setClassInput(e.target.value)}
          >
            <option value="">(nincs megadva)</option>
            {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button className="btn-primary p-[10px_20px] rounded-md font-bold" onClick={handleAdd}>➕ Hozzáadás</button>
      </div>

      {/* Filter */}
      <div className="flex gap-[10px] flex-wrap items-center mb-2.5">
        <div className="badge bg-[#e9ecef] text-[#495057]">Szűrés osztály szerint</div>
        <select 
          className="p-[8px_12px] rounded-md border border-[#ccc] bg-[#f8f9fa] text-[14px]"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
        >
          <option value="all">Minden osztály</option>
          {activeClasses.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <div className="ml-auto text-[13px] text-[#666]">
          Mentetlen változások: <b className="font-bold">{pendingChanges.size}</b>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-auto border border-[#ddd] rounded-lg">
        <table className="w-full border-collapse bg-white table-fixed">
          <colgroup>
            <col className="w-[60px]" />
            <col />
            <col className="w-[140px]" />
            <col className="w-[220px]" />
            <col className="w-[70px]" />
          </colgroup>
          <thead className="sticky top-0 bg-[#f8f9fa] border-b border-[#eee] z-[5]">
            <tr>
              <th className="text-left p-2.5 text-[12px] color-[#666] uppercase">#</th>
              <th className="text-left p-2.5 text-[12px] color-[#666] uppercase">Játékos</th>
              <th className="text-left p-2.5 text-[12px] color-[#666] uppercase">Osztály</th>
              <th className="text-center p-2.5 text-[12px] color-[#666] uppercase">Gól</th>
              <th className="text-right p-2.5 text-[12px] color-[#666] uppercase"> </th>
            </tr>
          </thead>
          <tbody>
            {filteredScorers.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-[18px] text-[#777] text-center">Még nincs gólszerző. Adj hozzá egy játékost!</td>
              </tr>
            ) : (
              filteredScorers.map((p, idx) => {
                const isPending = pendingChanges.has(p.id);
                return (
                  <tr key={p.id} className={`border-t border-[#eee] ${idx % 2 === 0 ? 'bg-white' : 'bg-[#fbfcfe]'}`}>
                    <td className="p-2.5 text-[#6c757d] font-bold">{idx + 1}</td>
                    <td className="p-2.5">
                      <div className="min-w-0">
                        <div className="font-bold text-[#222] whitespace-nowrap overflow-hidden text-ellipsis">{p.name}</div>
                        {isPending && <div className="mt-1.5"><span className="badge bg-[#fff3cd] text-[#856404] border border-[#ffeeba]">Nincs mentve</span></div>}
                      </div>
                    </td>
                    <td className="p-2.5 text-[#495057] font-bold">{p.className || <span className="text-[#adb5bd]">—</span>}</td>
                    <td className="p-2.5 text-center">
                      <div className="flex items-center justify-center gap-3">
                        <button 
                          className={`w-[38px] h-[38px] text-[22px] bg-[#e9ecef] text-[#495057] rounded-full flex items-center justify-center hover:bg-[#dee2e6] ${p.goals <= 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                          disabled={p.goals <= 0}
                          onClick={() => onAdjustGoal(p.id, -1)}
                        >−</button>
                        <div className="min-w-[46px] text-center font-black text-[18px] text-[#d63384]">{p.goals}</div>
                        <button 
                          className="w-[38px] h-[38px] text-[22px] bg-[#e9ecef] text-[#495057] rounded-full flex items-center justify-center hover:bg-[#dee2e6]"
                          onClick={() => onAdjustGoal(p.id, 1)}
                        >+</button>
                      </div>
                    </td>
                    <td className="p-2.5 text-right">
                      <button className="w-[38px] h-[38px] text-[18px] bg-[#e9ecef] text-[#495057] rounded-full flex items-center justify-center hover:bg-[#f8d7da] hover:text-[#721c24]" onClick={() => onDeleteScorer(p.id)}>🗑️</button>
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

export default TopScorerView;
