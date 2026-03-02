import React, { useState, useMemo } from 'react';
import { Scorer } from '../types';

interface ScorersProps {
    allScorers: Scorer[];
    setAllScorers: React.Dispatch<React.SetStateAction<Scorer[]>>;
    pendingScorerChanges: Map<string, Partial<Scorer>>;
    setPendingScorerChanges: React.Dispatch<React.SetStateAction<Map<string, Partial<Scorer>>>>;
}

export default function Scorers({ allScorers, setAllScorers, pendingScorerChanges, setPendingScorerChanges }: ScorersProps) {
    const [nameInput, setNameInput] = useState('');
    const [classInput, setClassInput] = useState('');
    const [filterClass, setFilterClass] = useState('all');

    const classOptions = useMemo(() => {
        const grades = ["IX", "X", "XI", "XII"];
        const letters = ["A","B","C","D","E","F","G"];
        const out: string[] = [];
        grades.forEach(g => letters.forEach(l => out.push(`${g}.${l}`)));
        return out;
    }, []);

    const existingClasses = useMemo(() => {
        const classes = new Set<string>();
        allScorers.forEach(p => {
            if (p.className && p.className.trim()) classes.add(p.className.trim());
        });
        return [...classes].sort((a,b) => a.localeCompare(b, "hu", { numeric: true }));
    }, [allScorers]);

    const filteredList = useMemo(() => {
        return allScorers.filter(p => {
            if (filterClass === "all") return true;
            return (p.className || "").trim() === filterClass;
        });
    }, [allScorers, filterClass]);

    const makeScorerId = (name: string, className: string) => {
        const base = (name || "").trim().toLowerCase();
        const cls = (className || "").trim().toLowerCase();
        return "sc_" + (base + "|" + cls).replace(/\s+/g, "_").replace(/[^a-z0-9_|\-áéíóöőúüű]/gi, "");
    };

    const addScorer = () => {
        const name = nameInput.trim();
        if (!name) { alert("Add meg a játékos nevét!"); return; }
        const id = makeScorerId(name, classInput);
        if (allScorers.find(p => p.id === id)) { alert("Ez a játékos már szerepel a listában."); return; }

        const newPlayer = { id, name, className: classInput, goals: 0 };
        setAllScorers(prev => [...prev, newPlayer]);
        setPendingScorerChanges(prev => new Map(prev).set(id, { ...newPlayer }));
        setNameInput('');
        setClassInput('');
    };

    const adjustGoal = (id: string, delta: number) => {
        setAllScorers(prev => prev.map(p => {
            if (p.id === id) {
                const nextGoals = Math.max(0, (p.goals || 0) + delta);
                setPendingScorerChanges(prevPending => new Map(prevPending).set(id, { ...p, goals: nextGoals }));
                return { ...p, goals: nextGoals };
            }
            return p;
        }));
    };

    const deleteScorer = (id: string) => {
        const p = allScorers.find(x => x.id === id);
        if (!p) return;
        if (!confirm(`Biztosan törlöd? \n${p.name}`)) return;
        setAllScorers(prev => prev.filter(x => x.id !== id));
        setPendingScorerChanges(prev => new Map(prev).set(id, { _deleted: true, id }));
    };

    const refreshScorers = () => {
        setAllScorers(prev => [...prev].sort((a, b) => {
            const dg = (b.goals || 0) - (a.goals || 0);
            if (dg !== 0) return dg;
            return (a.name || "").localeCompare((b.name || ""), "hu");
        }));
    };

    return (
        <div className="panel">
            <div className="panel-header-flex">
                <h2>🏆 Gólkirály (Foci)</h2>
                <div className="header-controls">
                    <button className="btn-tool" onClick={refreshScorers} title="Frissítés / Újrarendezés">🔄</button>
                </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: '15px' }}>
                <div className="form-group" style={{ margin: 0, flex: 1, minWidth: '220px' }}>
                    <label>Játékos neve</label>
                    <input type="text" value={nameInput} onChange={e => setNameInput(e.target.value)} placeholder="pl. Kiss Ádám" />
                </div>
                <div className="form-group" style={{ margin: 0, width: '180px' }}>
                    <label>Osztály</label>
                    <select value={classInput} onChange={e => setClassInput(e.target.value)} style={{ width: '100%', padding: '10px', border: '1px solid #ccc', borderRadius: '6px', background: '#fff' }}>
                        <option value="">(nincs megadva)</option>
                        {classOptions.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>
                <button className="btn-primary" onClick={addScorer}>➕ Hozzáadás</button>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '10px' }}>
                <div className="badge" style={{ background: '#e9ecef', color: '#495057' }}>Szűrés osztály szerint</div>
                <select value={filterClass} onChange={e => setFilterClass(e.target.value)} style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #ccc', background: '#f8f9fa' }}>
                    <option value="all">Minden osztály</option>
                    {existingClasses.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <div style={{ marginLeft: 'auto', fontSize: '13px', color: '#666' }}>
                    Mentetlen változások: <b>{pendingScorerChanges.size}</b>
                </div>
            </div>

            <div style={{ overflow: 'auto', border: '1px solid #ddd', borderRadius: '8px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', tableLayout: 'fixed' }}>
                    <colgroup>
                        <col style={{ width: '60px' }} />
                        <col />
                        <col style={{ width: '140px' }} />
                        <col style={{ width: '220px' }} />
                        <col style={{ width: '70px' }} />
                    </colgroup>
                    <thead style={{ position: 'sticky', top: 0, background: '#f8f9fa', borderBottom: '1px solid #eee', zIndex: 5 }}>
                        <tr>
                            <th style={{ textAlign: 'left', padding: '10px', fontSize: '12px', color: '#666', textTransform: 'uppercase' }}>#</th>
                            <th style={{ textAlign: 'left', padding: '10px', fontSize: '12px', color: '#666', textTransform: 'uppercase' }}>Játékos</th>
                            <th style={{ textAlign: 'left', padding: '10px', fontSize: '12px', color: '#666', textTransform: 'uppercase' }}>Osztály</th>
                            <th style={{ textAlign: 'center', padding: '10px', fontSize: '12px', color: '#666', textTransform: 'uppercase' }}>Gól</th>
                            <th style={{ textAlign: 'right', padding: '10px', fontSize: '12px', color: '#666', textTransform: 'uppercase' }}> </th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredList.length === 0 ? (
                            <tr><td colSpan={5} style={{ padding: '18px', color: '#777' }}>Még nincs gólszerző. Adj hozzá egy játékost!</td></tr>
                        ) : (
                            filteredList.map((p, idx) => (
                                <tr key={p.id} style={{ borderTop: '1px solid #eee', background: idx % 2 === 0 ? '#ffffff' : '#fbfcfe' }}>
                                    <td style={{ padding: '10px', color: '#6c757d', fontWeight: 700 }}>{idx + 1}</td>
                                    <td style={{ padding: '10px' }}>
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontWeight: 700, color: '#222', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                                            {pendingScorerChanges.has(p.id) && <div style={{ marginTop: '6px' }}><span className="badge" style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffeeba' }}>Nincs mentve</span></div>}
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px', color: '#495057', fontWeight: 700 }}>{p.className || "—"}</td>
                                    <td style={{ padding: '10px', textAlign: 'center' }}>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
                                            <button className="btn-tool" style={{ width: '38px', height: '38px', fontSize: '22px', opacity: p.goals <= 0 ? 0.45 : 1, cursor: p.goals <= 0 ? 'not-allowed' : 'pointer' }} disabled={p.goals <= 0} onClick={() => adjustGoal(p.id, -1)}>−</button>
                                            <div style={{ minWidth: '46px', textAlign: 'center', fontWeight: 900, fontSize: '18px', color: '#d63384' }}>{p.goals || 0}</div>
                                            <button className="btn-tool" style={{ width: '38px', height: '38px', fontSize: '22px' }} onClick={() => adjustGoal(p.id, 1)}>+</button>
                                        </div>
                                    </td>
                                    <td style={{ padding: '10px', textAlign: 'right' }}>
                                        <button className="btn-tool danger" style={{ width: '38px', height: '38px', fontSize: '18px' }} onClick={() => deleteScorer(p.id)}>🗑️</button>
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
