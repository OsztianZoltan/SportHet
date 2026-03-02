import React, { useState, useMemo } from 'react';
import { FairPlay, FairPlayHistoryItem } from '../../types';

interface FairPlayModalProps {
    className: string;
    allFairPlay: FairPlay[];
    onClose: () => void;
    onSave: (className: string, data: Partial<FairPlay>) => void;
}

export default function FairPlayModal({ className, allFairPlay, onClose, onSave }: FairPlayModalProps) {
    const target = allFairPlay.find(x => x.className === className);
    if (!target) return null;

    const [tab, setTab] = useState<'penalty' | 'reward'>('penalty');
    const [penaltyCategoryIdx, setPenaltyCategoryIdx] = useState(0);
    const [points, setPoints] = useState<string>("");
    const [reason, setReason] = useState("");
    const [exclude, setExclude] = useState(false);

    const categories = [
        { key: "Gyűlöletbeszéd", min: 50, max: 100, consequence: "" },
        { key: "Rongálás (felszerelések, helyszín, személyes tárgyak stb.)", min: 200, max: 400, consequence: "kártérítés" },
        { key: "Akaratlagos testi sértés", min: null, max: null, consequence: "kizárás / iskolai eljárás", special: "exclude" },
        { key: "Tudatmódosító szerek fogyasztása sportok előtt", min: 200, max: 200, consequence: "" },
        { key: "Szervezőkkel való nem helyén való magatartás", min: 100, max: 100, consequence: "" },
        { key: "Bírókkal szembeni tiszteletlen viselkedés", min: 150, max: 150, consequence: "" },
        { key: "Szervező, bíró vagy tanár figyelmeztetésének figyelmen kívül hagyása", min: 150, max: 150, consequence: "" }
    ];

    const currentCategory = categories[penaltyCategoryIdx];

    const handleApply = () => {
        const pts = parseInt(points || "0");
        const now = new Date().toISOString();
        const updated = { ...target };
        
        if (tab === 'penalty') {
            if (exclude || currentCategory.special === 'exclude') {
                if (!confirm(`Biztosan kizárod ezt az osztályt? (${className})`)) return;
                const prevPoints = updated.excluded ? 0 : (updated.points || 0);
                updated.excluded = true;
                updated.points = 0;
                updated.penaltyHistory = [...updated.penaltyHistory, { points: prevPoints, category: currentCategory.key, reason, at: now, mode: 'exclude' }];
            } else {
                if (!pts || pts <= 0) { alert("Adj meg levonandó pontot!"); return; }
                updated.points = Math.max(0, (updated.points || 0) - pts);
                updated.penaltyHistory = [...updated.penaltyHistory, { points: pts, category: currentCategory.key, reason, at: now }];
            }
            updated.lastType = 'penalty';
            updated.lastCategory = currentCategory.key;
        } else {
            if (!pts || pts <= 0) { alert("Adj meg jutalom pontot!"); return; }
            updated.points = (updated.points || 0) + pts;
            updated.rewardHistory = [...updated.rewardHistory, { points: pts, reason, at: now }];
            updated.lastType = 'reward';
        }

        updated.lastChange = tab === 'penalty' ? -pts : pts;
        updated.lastReason = reason;
        updated.updatedAt = now;

        onSave(className, updated);
    };

    const formatHuDateTime = (iso: string) => {
        try {
            const d = new Date(iso);
            if (isNaN(d.getTime())) return "";
            return d.toLocaleString("hu-HU", { year:"numeric", month:"2-digit", day:"2-digit", hour:"2-digit", minute:"2-digit" });
        } catch { return ""; }
    };

    const renderHistory = (items: FairPlayHistoryItem[], type: 'penalty' | 'reward') => {
        if (items.length === 0) return <div className="fp-history-empty">Még nincs {type === 'penalty' ? 'szankció' : 'jutalom'}.</div>;
        return [...items].sort((a,b) => (b.at||"").localeCompare(a.at||"")).map((it, i) => (
            <div key={i} className="fp-history-item">
                <div className={`fp-history-pill ${type}`}>{type === 'penalty' ? '-' : '+'}{Math.abs(it.points || 0)}</div>
                <div className="fp-history-main">
                    <div className="fp-history-title">{it.category || (type === 'penalty' ? 'Szankció' : 'Jutalom')}</div>
                    <div className="fp-history-meta"><span>🕒 {formatHuDateTime(it.at)}</span></div>
                    {it.reason && <div className="fp-history-reason">{it.reason}</div>}
                </div>
            </div>
        ));
    };

    return (
        <div className="modal">
            <div className="modal-content" style={{ maxWidth: '520px' }}>
                <div className="modal-header">🤝 Fair play művelet: {className}</div>

                <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                    <button className={tab === 'penalty' ? 'btn-primary' : 'btn-secondary'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setTab('penalty')}>⚠️ Szankció</button>
                    <button className={tab === 'reward' ? 'btn-primary' : 'btn-secondary'} style={{ flex: 1, justifyContent: 'center' }} onClick={() => setTab('reward')}>🎁 Jutalom</button>
                </div>

                {tab === 'penalty' ? (
                    <div>
                        <div className="form-group">
                            <label>Kategória</label>
                            <select value={penaltyCategoryIdx} onChange={e => setPenaltyCategoryIdx(parseInt(e.target.value))}>
                                {categories.map((c, i) => <option key={i} value={i}>{c.key}</option>)}
                            </select>
                            <span className="hint-text">{currentCategory.consequence ? `Következmény: ${currentCategory.consequence}` : ""}</span>
                        </div>
                        <div className="form-group">
                            <label>Levonás (pont)</label>
                            <input type="number" value={points} onChange={e => setPoints(e.target.value)} placeholder="pl. 100" />
                            <span className="hint-text">
                                {currentCategory.special === 'exclude' ? "⚠️ Ez jellemzően kizárással jár." : 
                                 (currentCategory.min !== null ? `Ajánlott levonás: ${currentCategory.min}${currentCategory.max !== currentCategory.min ? `–${currentCategory.max}` : ""} pont` : "")}
                            </span>
                        </div>
                        <div className="form-group">
                            <label>Indoklás (opcionális)</label>
                            <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="pl. sportszerűtlen viselkedés" />
                        </div>
                        <div className="form-group" style={{ background: '#fff3cd', border: '1px solid #ffeeba', padding: '10px', borderRadius: '8px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', margin: 0 }}>
                                <input type="checkbox" checked={exclude} onChange={e => setExclude(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                                Kizárás (pont = 0)
                            </label>
                            <span className="hint-text" style={{ marginTop: '6px', display: 'block' }}>Ha bekapcsolod, a pontszám 0 lesz és “kizárt” státuszt kap.</span>
                        </div>
                        <hr style={{ border: 0, borderTop: '1px solid #eee', margin: '16px 0' }} />
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <div style={{ fontWeight: 800, color: '#333' }}>🧾 Eddigi szankciók</div>
                                <div style={{ fontSize: '12px', color: '#777' }}>{target.penaltyHistory.length} db</div>
                            </div>
                            <div className="fp-history">{renderHistory(target.penaltyHistory, 'penalty')}</div>
                        </div>
                    </div>
                ) : (
                    <div>
                        <div className="form-group">
                            <label>Jutalom (pont)</label>
                            <input type="number" value={points} onChange={e => setPoints(e.target.value)} placeholder="pl. 50" />
                            <span className="hint-text">Ez hozzáadódik az összponthoz.</span>
                        </div>
                        <div className="form-group">
                            <label>Indoklás (opcionális)</label>
                            <input type="text" value={reason} onChange={e => setReason(e.target.value)} placeholder="pl. példamutató magatartás" />
                        </div>
                        <hr style={{ border: 0, borderTop: '1px solid #eee', margin: '16px 0' }} />
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                                <div style={{ fontWeight: 800, color: '#333' }}>🧾 Eddigi jutalmak</div>
                                <div style={{ fontSize: '12px', color: '#777' }}>{target.rewardHistory.length} db</div>
                            </div>
                            <div className="fp-history">{renderHistory(target.rewardHistory, 'reward')}</div>
                        </div>
                    </div>
                )}

                <div className="modal-footer">
                    <button className="btn-secondary" onClick={onClose}>Mégse</button>
                    <button className="btn-primary" onClick={handleApply}>OK</button>
                </div>
            </div>
        </div>
    );
}
