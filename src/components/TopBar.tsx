import React, { useMemo } from 'react';
import { Match } from '../types';

interface TopBarProps {
    filterSport: string;
    setFilterSport: (v: string) => void;
    filterTeam: string;
    setFilterTeam: (v: string) => void;
    filterDay: string;
    setFilterDay: (v: string) => void;
    allMatches: Match[];
    onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onExport: () => void;
    onRefresh: () => void;
    onClear: () => void;
    showFilters: boolean;
}

export default function TopBar({ 
    filterSport, setFilterSport, 
    filterTeam, setFilterTeam, 
    filterDay, setFilterDay, 
    allMatches, 
    onImport, onExport, onRefresh, onClear,
    showFilters
}: TopBarProps) {

    const sports = useMemo(() => [...new Set(allMatches.map(m => m.sport))].sort(), [allMatches]);
    
    const teams = useMemo(() => {
        const t = new Set<string>();
        allMatches.forEach(m => {
            if(m.teamA && m.teamA !== "TBD" && m.teamA.trim()) t.add(m.teamA);
            if(m.teamB && m.teamB !== "TBD" && m.teamB.trim()) t.add(m.teamB);
        });
        return [...t].sort((a, b) => a.localeCompare(b, 'hu', {numeric: true}));
    }, [allMatches]);

    const days = useMemo(() => {
        const uniqueDays: string[] = [];
        const seenDays = new Set<string>();
        let hasWaiting = false;
        allMatches.forEach(match => {
            if (!match.startTime) { hasWaiting = true; return; }
            const d = new Date(match.startTime);
            if(isNaN(d.getTime())) { hasWaiting = true; return; }
            const dayNameRaw = d.toLocaleDateString('hu-HU', { weekday: 'long' });
            const formattedDay = dayNameRaw.charAt(0).toUpperCase() + dayNameRaw.slice(1);
            if (!seenDays.has(formattedDay)) { seenDays.add(formattedDay); uniqueDays.push(formattedDay); }
        });
        const dayOrder = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek", "Szombat", "Vasárnap"];
        uniqueDays.sort((a, b) => {
            let idxA = dayOrder.indexOf(a); if (idxA === -1) idxA = 99; 
            let idxB = dayOrder.indexOf(b); if (idxB === -1) idxB = 99;
            return idxA - idxB;
        });
        if (hasWaiting) uniqueDays.push("Időpontra várakozik");
        return uniqueDays;
    }, [allMatches]);

    const resetFilters = () => {
        setFilterSport('all');
        setFilterTeam('all');
        setFilterDay('all');
    };

    return (
        <div className="top-bar">
            <div className="brand-section">
                <h1 onClick={resetFilters} title="Szűrők törlése és visszaállítás">Kezelőpult</h1>
                
                <div className="tools-section">
                    <input type="file" id="jsonInput" accept=".json" style={{ display: 'none' }} onChange={onImport} />
                    <button className="btn-tool" onClick={() => document.getElementById('jsonInput')?.click()} title="JSON Import (Feltöltés)">📂</button>
                    <button className="btn-tool" onClick={onExport} title="JSON Export (Biztonsági mentés)">💾</button>
                    
                    <button className="btn-tool" onClick={onRefresh} title="Frissítés (Változások elvetése)">🔄</button>
                    <button className="btn-tool danger" onClick={onClear} title="TELJES TÖRLÉS">🗑️</button>
                </div>
            </div>

            {showFilters && (
                <div className="filter-section">
                    <select value={filterSport} onChange={e => setFilterSport(e.target.value)}>
                        <option value="all">Minden Sportág</option>
                        {sports.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    
                    <select value={filterTeam} onChange={e => setFilterTeam(e.target.value)}>
                        <option value="all">Minden Osztály</option>
                        {teams.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>

                    <select value={filterDay} onChange={e => setFilterDay(e.target.value)}>
                        <option value="all">Minden Nap</option>
                        {days.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>

                    <button className="btn-reset" onClick={resetFilters} title="Szűrők törlése">❌</button>
                </div>
            )}
        </div>
    );
}
