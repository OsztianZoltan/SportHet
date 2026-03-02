import React, { useState, useEffect } from 'react';
import { Match } from '../../types';

interface EditMatchModalProps {
    id: string;
    allMatches: Match[];
    onClose: () => void;
    onSave: (id: string, data: Partial<Match>) => void;
    onDelete: (id: string) => void;
}

export default function EditMatchModal({ id, allMatches, onClose, onSave, onDelete }: EditMatchModalProps) {
    const match = allMatches.find(m => m.id === id);
    
    const [teamA, setTeamA] = useState(match?.teamA || "");
    const [teamB, setTeamB] = useState(match?.teamB || "");
    const [sport, setSport] = useState(match?.sport || "");
    const [round, setRound] = useState(match?.round || "");
    const [location, setLocation] = useState(match?.location || "");
    const [scoreA, setScoreA] = useState<string>(match?.scoreA !== null && match?.scoreA !== undefined ? match.scoreA.toString() : "");
    const [scoreB, setScoreB] = useState<string>(match?.scoreB !== null && match?.scoreB !== undefined ? match.scoreB.toString() : "");
    const [date, setDate] = useState("");
    const [hour, setHour] = useState<number | "">(14);
    const [minute, setMinute] = useState<number | "">(0);
    const [duration, setDuration] = useState(45);
    const [endTime, setEndTime] = useState("--:--");

    useEffect(() => {
        if (match?.startTime && match.startTime.includes('T')) {
            const parts = match.startTime.split('T');
            setDate(parts[0]);
            const timeParts = parts[1].split(':');
            setHour(parseInt(timeParts[0]));
            setMinute(parseInt(timeParts[1]));
            
            if (match.endTime) {
                const startD = new Date(match.startTime);
                const endD = new Date(match.endTime);
                const diffMins = Math.round((endD.getTime() - startD.getTime()) / 60000);
                setDuration(diffMins > 0 ? diffMins : 45);
            }
        } else {
            setDate(new Date().toISOString().split('T')[0]);
        }
    }, [match]);

    useEffect(() => {
        if (hour !== "" && minute !== "") {
            const time = new Date();
            time.setHours(hour as number);
            time.setMinutes((minute as number) + duration);
            setEndTime(`${time.getHours().toString().padStart(2, '0')}:${time.getMinutes().toString().padStart(2, '0')}`);
        } else {
            setEndTime("--:--");
        }
    }, [hour, minute, duration]);

    const handleSave = () => {
        const sA = scoreA === "" ? null : parseInt(scoreA);
        const sB = scoreB === "" ? null : parseInt(scoreB);
        
        let finalStartTime = "";
        let finalEndTime = "";

        if (date && hour !== "" && minute !== "") {
            const hh = hour.toString().padStart(2, '0');
            const mm = minute.toString().padStart(2, '0');
            finalStartTime = `${date}T${hh}:${mm}`;
            const d = new Date(finalStartTime);
            d.setMinutes(d.getMinutes() + duration);
            const pad = (n: number) => n.toString().padStart(2, '0');
            finalEndTime = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
        }

        onSave(id, {
            id,
            teamA, teamB, sport, round, location,
            scoreA: sA, scoreB: sB,
            startTime: finalStartTime,
            endTime: finalEndTime,
            isFinished: match?.isFinished || false
        });
    };

    return (
        <div className="modal">
            <div className="modal-content">
                <div className="modal-header">✏️ Meccs Szerkesztése</div>
                
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                    <div className="form-group">
                        <label>Hazai (Team A)</label>
                        <input type="text" value={teamA} onChange={e => setTeamA(e.target.value)} placeholder="Csapat A" />
                    </div>
                    <div className="form-group">
                        <label>Vendég (Team B)</label>
                        <input type="text" value={teamB} onChange={e => setTeamB(e.target.value)} placeholder="Csapat B" />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '5px' }}>
                    <div className="form-group score-input-wrapper">
                        <label>Eredmény (A)</label>
                        <input type="number" value={scoreA} onChange={e => setScoreA(e.target.value)} placeholder="-" min="0" />
                    </div>
                    <div className="form-group score-input-wrapper">
                        <label>Eredmény (B)</label>
                        <input type="number" value={scoreB} onChange={e => setScoreB(e.target.value)} placeholder="-" min="0" />
                    </div>
                </div>

                <div style={{ textAlign: 'center' }}>
                    <button type="button" className="score-reset-btn" onClick={() => { setScoreA(""); setScoreB(""); }}>🔄 Visszaállítás</button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                    <div className="form-group">
                        <div className="time-inputs">
                            <div className="time-input-group" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                <input type="number" value={hour} onChange={e => setHour(e.target.value === "" ? "" : parseInt(e.target.value))} min="0" max="23" placeholder="HH" />
                                <span style={{ fontWeight: 'bold' }}>:</span>
                                <input type="number" value={minute} onChange={e => setMinute(e.target.value === "" ? "" : parseInt(e.target.value))} min="0" max="59" step="5" placeholder="MM" />
                            </div>
                        </div>
                        <div style={{ marginTop: '5px', fontSize: '13px', color: '#0d6efd', fontWeight: 600 }}>
                            🏁 Vége: <span>{endTime}</span>
                        </div>
                    </div>
                    <div className="form-group">
                        <label>Hossz (perc)</label>
                        <input type="number" value={duration} onChange={e => setDuration(parseInt(e.target.value))} min="5" step="5" />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '10px' }}>
                    <div className="form-group">
                        <label>Dátum (Nap)</label>
                        <input type="date" value={date} onChange={e => setDate(e.target.value)} style={{ height: '46px' }} />
                    </div>
                    <div className="form-group">
                        <label>Helyszín</label>
                        <input type="text" value={location} onChange={e => setLocation(e.target.value)} placeholder="pl. Pálya 1" />
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                    <div className="form-group">
                        <label>Sportág</label>
                        <input type="text" value={sport} onChange={e => setSport(e.target.value)} placeholder="pl. Foci" />
                    </div>
                    <div className="form-group">
                        <label>Típus (Forduló)</label>
                        <input type="text" value={round} onChange={e => setRound(e.target.value)} placeholder="pl. Selejtező" />
                    </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '15px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', alignItems: 'flex-start' }}>
                        <button type="button" className="btn-danger btn-icon" onClick={() => onDelete(id)} title="Törlés">🗑️</button>
                        <div style={{ fontSize: '10px', color: '#ccc', fontFamily: 'monospace' }}>ID: <span>{id}</span></div>
                    </div>
                    <div className="modal-footer" style={{ marginTop: 0 }}>
                        <button className="btn-secondary" onClick={onClose}>Mégse</button>
                        <button className="btn-success" onClick={handleSave}>Kész</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
