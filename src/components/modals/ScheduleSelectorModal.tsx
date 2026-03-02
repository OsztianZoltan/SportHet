import React, { useState, useMemo, useEffect } from 'react';
import { Match } from '../../types';

interface ScheduleSelectorModalProps {
    slot: { location: string, hour: number, minute: number };
    allMatches: Match[];
    onClose: () => void;
    onSelectMatch: (matchId: string) => void;
    onCreateNew: () => void;
}

export default function ScheduleSelectorModal({ slot, allMatches, onClose, onSelectMatch, onCreateNew }: ScheduleSelectorModalProps) {
    const [hour, setHour] = useState(slot.hour);
    const [minute, setMinute] = useState(slot.minute);
    const [endTime, setEndTime] = useState("--:--");

    const duration = 45; // Default duration

    useEffect(() => {
        const time = new Date();
        time.setHours(hour);
        time.setMinutes(minute + duration);
        setEndTime(`${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`);
    }, [hour, minute]);

    const candidates = useMemo(() => {
        const list = allMatches.filter(m => {
            if (m._isDeleted || m.isFinished) return false;
            const hasTime = m.startTime && !isNaN(new Date(m.startTime).getTime());
            if (hasTime) return false;
            
            if (m.location && m.location !== "") {
                return m.location === slot.location;
            }
            return true;
        });

        const roundRank = ["Csoportkör", "Selejtező", "Nyolcaddöntő", "Negyeddöntő", "Elődöntő", "Bronzmérkőzés", "Döntő"];
        list.sort((a, b) => {
            const getRank = (r: string) => {
                if (!r) return 100;
                const idx = roundRank.findIndex(k => r.includes(k));
                return idx === -1 ? 99 : idx;
            };
            return getRank(a.round) - getRank(b.round);
        });
        return list;
    }, [allMatches, slot.location]);

    return (
        <div className="modal">
            <div className="modal-content" style={{ maxWidth: '750px' }}>
                <div className="modal-header">📅 Időpont kiosztása</div>
                <p style={{ color: '#666', fontSize: '14px', marginTop: '-15px', marginBottom: '20px' }}>
                    Válassz egy meglévő (időpont nélküli) meccset, vagy hozz létre újat!
                </p>
                
                <div className="modal-time-selector">
                    <label>Kezdés:</label>
                    <input type="number" value={hour} onChange={e => setHour(parseInt(e.target.value))} min="0" max="23" /> : 
                    <input type="number" value={minute} onChange={e => setMinute(parseInt(e.target.value))} min="0" max="59" step="5" />
                    <span style={{ marginLeft: '15px', fontWeight: 'bold', color: '#666' }}>🏁 <span>{endTime}</span></span>
                </div>

                <div style={{ maxHeight: '450px', overflowY: 'auto', overflowX: 'hidden', marginBottom: '20px' }}>
                    {candidates.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '20px', color: '#888' }}>Nincs várakozó meccs.</div>
                    ) : (
                        candidates.map(m => (
                            <div key={m.id} className="match-option" onClick={() => onSelectMatch(m.id)}>
                                <div>
                                    <strong>{m.teamA} vs {m.teamB}</strong>
                                    <span>{m.round} • {m.sport}</span>
                                </div>
                                <div style={{ fontSize: '18px' }}>👉</div>
                            </div>
                        ))
                    )}
                </div>

                <div className="modal-footer" style={{ justifyContent: 'flex-end', gap: '10px' }}>
                    <button className="btn-secondary" onClick={onClose}>Mégse</button>
                    <button className="btn-primary" onClick={onCreateNew}>➕ Teljesen Új Meccs</button>
                </div>
            </div>
        </div>
    );
}
