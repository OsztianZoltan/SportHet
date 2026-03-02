import React, { useState, useMemo } from 'react';
import { Match } from '../../types';

interface ScoreModalProps {
    id: string;
    allMatches: Match[];
    onClose: () => void;
    onSave: (id: string, data: Partial<Match>, promoteData?: { id: string, changes: Partial<Match> }) => void;
}

export default function ScoreModal({ id, allMatches, onClose, onSave }: ScoreModalProps) {
    const match = allMatches.find(m => m.id === id);
    if (!match) return null;

    const [scoreA, setScoreA] = useState<string>(match.scoreA !== null && match.scoreA !== undefined ? match.scoreA.toString() : "");
    const [scoreB, setScoreB] = useState<string>(match.scoreB !== null && match.scoreB !== undefined ? match.scoreB.toString() : "");
    const [isFinished, setIsFinished] = useState(match.isFinished);
    const [autoPromote, setAutoPromote] = useState(true);

    const promoteInfo = useMemo(() => {
        if (!match.nextMatchId) return null;
        if (scoreA === "" || scoreB === "") return { possible: false, hint: "Írd be az eredményt a továbbjutáshoz." };
        
        const sA = parseInt(scoreA);
        const sB = parseInt(scoreB);
        
        if (sA === sB) return { possible: false, hint: "Döntetlen eredményt nem lehet továbbítani!" };
        
        const winnerName = sA > sB ? match.teamA : match.teamB;
        const nextMatchObj = allMatches.find(m => m.id === match.nextMatchId);
        const nextMatchName = nextMatchObj ? `${nextMatchObj.round} (${nextMatchObj.sport})` : match.nextMatchId;
        const slotName = match.nextMatchSlot === "teamA" ? "Hazai" : "Vendég";

        return { 
            possible: true, 
            winnerName,
            hint: `A győztes <b>${winnerName}</b> bekerül ide: <br>👉 ${nextMatchName} (mint ${slotName}).`
        };
    }, [match, scoreA, scoreB, allMatches]);

    const handleSave = () => {
        const sA = scoreA === "" ? null : parseInt(scoreA);
        const sB = scoreB === "" ? null : parseInt(scoreB);
        
        let promoteData;
        if (isFinished && autoPromote && promoteInfo?.possible && promoteInfo.winnerName) {
            const changes: any = {};
            changes[match.nextMatchSlot!] = promoteInfo.winnerName;
            promoteData = { id: match.nextMatchId!, changes };
        }

        onSave(id, { scoreA: sA, scoreB: sB, isFinished }, promoteData);
    };

    return (
        <div className="modal">
            <div className="modal-content">
                <div className="modal-header">🏆 Eredmény Rögzítése</div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '10px', textAlign: 'center' }}>
                    <div>
                        <label style={{ fontSize: '16px', fontWeight: 800, display: 'block', marginBottom: '5px', color: '#0d6efd' }}>{match.teamA}</label>
                        <input type="number" value={scoreA} onChange={e => setScoreA(e.target.value)} placeholder="-" min="0"
                               style={{ width: '80px', height: '50px', fontSize: '28px', textAlign: 'center', fontWeight: 'bold', border: '2px solid #ced4da', borderRadius: '8px' }} />
                    </div>
                    <div>
                        <label style={{ fontSize: '16px', fontWeight: 800, display: 'block', marginBottom: '5px', color: '#d63384' }}>{match.teamB}</label>
                        <input type="number" value={scoreB} onChange={e => setScoreB(e.target.value)} placeholder="-" min="0"
                               style={{ width: '80px', height: '50px', fontSize: '28px', textAlign: 'center', fontWeight: 'bold', border: '2px solid #ced4da', borderRadius: '8px' }} />
                    </div>
                </div>

                <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                    <button type="button" className="score-reset-btn" onClick={() => { setScoreA(""); setScoreB(""); }}>🔄 Visszaállítás (Törlés)</button>
                </div>

                <hr style={{ border: 0, borderTop: '1px solid #eee', margin: '20px 0' }} />

                <div className="form-group">
                    <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '15px' }}>
                        <input type="checkbox" checked={isFinished} onChange={e => setIsFinished(e.target.checked)} style={{ width: '20px', height: '20px', marginRight: '10px' }} /> 
                        Mérkőzés végleges lezárása
                    </label>
                </div>

                {match.nextMatchId && (
                    <div className={`form-group ${!promoteInfo?.possible ? 'disabled-option' : ''}`} style={{ background: '#f8f9fa', padding: '12px', borderRadius: '8px', border: '1px solid #e9ecef' }}>
                        <label style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold', color: '#333' }}>
                            <input type="checkbox" checked={autoPromote} disabled={!promoteInfo?.possible} onChange={e => setAutoPromote(e.target.checked)} style={{ width: '18px', height: '18px', marginRight: '10px' }} /> 
                            Győztes automatikus továbbítása
                        </label>
                        <span className="hint-text" dangerouslySetInnerHTML={{ __html: promoteInfo?.hint || "" }}></span>
                    </div>
                )}

                <div className="modal-footer">
                    <button className="btn-secondary" onClick={onClose}>Mégse</button>
                    <button className="btn-primary" onClick={handleSave}>Kész</button>
                </div>
            </div>
        </div>
    );
}
