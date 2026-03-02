import React, { useState, useMemo, useEffect } from 'react';
import { FairPlay } from '../types';

interface FairPlayViewProps {
    allFairPlay: FairPlay[];
    setAllFairPlay: React.Dispatch<React.SetStateAction<FairPlay[]>>;
    pendingFairPlayChanges: Map<string, Partial<FairPlay>>;
    setPendingFairPlayChanges: React.Dispatch<React.SetStateAction<Map<string, Partial<FairPlay>>>>;
    onOpenModal: (className: string) => void;
}

export default function FairPlayView({ allFairPlay, setAllFairPlay, pendingFairPlayChanges, onOpenModal }: FairPlayViewProps) {
    const [search, setSearch] = useState('');

    const classOptions = useMemo(() => {
        const grades = ["IX", "X", "XI", "XII"];
        const letters = ["A","B","C","D","E","F","G"];
        const out: string[] = [];
        grades.forEach(g => letters.forEach(l => out.push(`${g}.${l}`)));
        return out;
    }, []);

    useEffect(() => {
        if (allFairPlay.length === 0) {
            const initial = classOptions.map(cls => ({
                className: cls,
                points: 1000,
                excluded: false,
                updatedAt: new Date().toISOString(),
                penaltyHistory: [],
                rewardHistory: []
            }));
            setAllFairPlay(initial);
        }
    }, [allFairPlay.length, classOptions, setAllFairPlay]);

    const sortedList = useMemo(() => {
        const list = [...allFairPlay];
        list.sort((a, b) => {
            const pa = a.excluded ? 0 : (a.points || 0);
            const pb = b.excluded ? 0 : (b.points || 0);
            const dp = pb - pa;
            if (dp !== 0) return dp;
            return (a.className || "").localeCompare((b.className || ""), "hu", { numeric: true });
        });
        
        if (search.trim()) {
            return list.filter(x => x.className.toUpperCase().includes(search.trim().toUpperCase()));
        }
        return list;
    }, [allFairPlay, search]);

    return (
        <div className="panel">
            <div className="panel-header-flex">
                <h2>🤝 Fair play (Admin)</h2>
                <div className="header-controls">
                    <button className="btn-primary" style={{ justifyContent: 'center' }} title="Jelenleg nincs funkció">🔒 Fair play lezárása</button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '12px' }}>
                <div className="form-group" style={{ margin: 0, flex: 1, minWidth: '240px' }}>
                    <label>Keresés osztályra</label>
                    <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="pl. IX.C" />
                </div>
                <div style={{ marginLeft: 'auto', fontSize: '13px', color: '#666' }}>
                    Mentetlen változások: <b>{pendingFairPlayChanges.size}</b>
                </div>
            </div>

            <div className="fp-table-wrap">
                <table className="fp-table">
                    <thead>
                        <tr>
                            <th style={{ width: '70px' }}>#</th>
                            <th style={{ width: '160px' }}>Osztály</th>
                            <th>Pont</th>
                            <th style={{ width: '220px' }}>Művelet</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedList.length === 0 ? (
                            <tr><td colSpan={4} style={{ padding: '18px', color: '#777' }}>Nincs találat.</td></tr>
                        ) : (
                            sortedList.map((x, idx) => (
                                <tr key={x.className}>
                                    <td style={{ fontWeight: 800, color: '#666' }}>{idx + 1}</td>
                                    <td style={{ fontWeight: 900, color: '#222' }}>
                                        {x.className}
                                        <div style={{ marginTop: '6px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                                            {pendingFairPlayChanges.has(x.className) && <span className="badge" style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffeeba' }}>Nincs mentve</span>}
                                            {x.excluded && <div style={{ marginTop: '6px' }}><span className="fp-excluded">KIZÁRVA</span></div>}
                                        </div>
                                    </td>
                                    <td className="fp-points">{x.excluded ? 0 : (x.points ?? 0)}</td>
                                    <td>
                                        <button className="btn-primary" onClick={() => onOpenModal(x.className)}>⚙️ Szankció / Jutalom</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
