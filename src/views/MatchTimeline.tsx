import React, { useMemo, useEffect, useRef } from 'react';
import { Match } from '../types';

interface MatchTimelineProps {
    matches: Match[];
    pendingChanges: Map<string, Partial<Match>>;
    filterSport: string;
    filterTeam: string;
    filterDay: string;
    onEdit: (id: string) => void;
    onScore: (id: string) => void;
    onDelete: (id: string) => void;
}

export default function MatchTimeline({ 
    matches, pendingChanges, filterSport, filterTeam, filterDay, 
    onEdit, onScore, onDelete 
}: MatchTimelineProps) {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const hasAutoScrolled = useRef(false);

    const filtered = useMemo(() => {
        return matches.filter(m => {
            if (m._isDeleted) return false;
            if (filterSport !== 'all' && m.sport !== filterSport) return false;
            if (filterTeam !== 'all' && m.teamA !== filterTeam && m.teamB !== filterTeam) return false;
            return true;
        });
    }, [matches, filterSport, filterTeam]);

    const grouped = useMemo(() => {
        const active: Match[] = [];
        const waiting: Match[] = [];
        const finished: Match[] = [];

        filtered.forEach(m => {
            if (m.isFinished) {
                finished.push(m);
            } else {
                const hasTime = m.startTime && !isNaN(new Date(m.startTime).getTime());
                if (hasTime) active.push(m);
                else waiting.push(m);
            }
        });

        const sortByDate = (a: Match, b: Match) => {
            const dateA = a.startTime ? new Date(a.startTime).getTime() : 8640000000000000;
            const dateB = b.startTime ? new Date(b.startTime).getTime() : 8640000000000000;
            return dateA - dateB;
        };

        active.sort(sortByDate);
        finished.sort(sortByDate);

        // Group active by day
        const dayGroups: { [key: string]: Match[] } = {};
        active.forEach(m => {
            const dateObj = new Date(m.startTime);
            const dateStr = dateObj.toLocaleDateString('hu-HU', { weekday: 'long', month: 'long', day: 'numeric' });
            const fullDateHeader = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
            
            // Apply day filter
            if (filterDay !== 'all' && filterDay !== "Időpontra várakozik") {
                let dName = dateObj.toLocaleDateString('hu-HU', { weekday: 'long' });
                dName = dName.charAt(0).toUpperCase() + dName.slice(1);
                if (dName !== filterDay) return;
            }

            if (!dayGroups[fullDateHeader]) dayGroups[fullDateHeader] = [];
            dayGroups[fullDateHeader].push(m);
        });

        return { dayGroups, waiting: filterDay === 'all' || filterDay === "Időpontra várakozik" ? waiting : [], finished: filterDay === 'all' ? finished : [] };
    }, [filtered, filterDay]);

    useEffect(() => {
        if (!hasAutoScrolled.current && Object.keys(grouped.dayGroups).length > 0) {
            const firstGroup = Object.keys(grouped.dayGroups)[0];
            const firstMatch = grouped.dayGroups[firstGroup][0];
            if (firstMatch) {
                const el = document.getElementById(`match-card-${firstMatch.id}`);
                if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    hasAutoScrolled.current = true;
                }
            }
        }
    }, [grouped]);

    const getSportColor = (sportName: string) => {
        if (!sportName) return "#6c757d"; 
        const colorPalette = ["#28a745", "#fd7e14", "#6f42c1", "#e83e8c", "#007bff", "#dc3545", "#17a2b8", "#20c997", "#d63384", "#6610f2", "#8540f5", "#3d8bfd"];
        let hash = 0;
        for (let i = 0; i < sportName.length; i++) { hash = sportName.charCodeAt(i) + ((hash << 5) - hash); }
        const index = Math.abs(hash) % colorPalette.length;
        return colorPalette[index];
    };

    const renderCard = (m: Match, isTimeValid: boolean) => {
        const dateObj = m.startTime ? new Date(m.startTime) : null;
        const timeStr = (isTimeValid && dateObj) ? dateObj.toLocaleTimeString('hu-HU', { hour: '2-digit', minute:'2-digit'}) : "--:--";
        const sportColor = getSportColor(m.sport);
        const isManual = m.id.startsWith("new_");
        const showScore = m.scoreA !== null && m.scoreB !== null && m.scoreA !== undefined;

        let statusBadge = m.isFinished ? "✅ Lezárva" : "⏳ Aktív";
        if (!isTimeValid) statusBadge = "📅 Tervezés alatt";
        else if (m.teamA === "TBD") statusBadge = "🔒 Várakozó";
        if (pendingChanges.has(m.id)) statusBadge += " (Nincs mentve!)";

        return (
            <div 
                key={m.id}
                id={`match-card-${m.id}`}
                className={`match-card ${m.isFinished ? 'finished' : ''} ${pendingChanges.has(m.id) ? 'unsaved-change' : ''}`}
                style={{ borderLeftColor: sportColor }}
            >
                <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                    <div className="time-box">
                        <div className="time">{timeStr}</div>
                        <div className="loc">{m.location || "-"}</div>
                    </div>
                    <div className="match-details">
                        <div className="match-teams">
                            {m.teamA} vs {m.teamB} {showScore && <span className="score-display">{m.scoreA} - {m.scoreB}</span>}
                        </div>
                        <div className="match-meta">
                            {isManual && <span className="badge" style={{ background: '#fff3cd', color: '#856404', border: '1px solid #ffeeba', marginRight: '5px' }} title="Kézzel létrehozott">✋ Kézi</span>}
                            <span className="badge badge-sport">{m.sport}</span>
                            <span className="badge badge-round">{m.round}</span>
                            <span className={`badge ${pendingChanges.has(m.id) ? 'badge-unsaved' : ''}`}>{statusBadge}</span>
                        </div>
                    </div>
                    <div className="match-actions">
                        <button className="btn-danger btn-icon" onClick={() => onDelete(m.id)} title="Törlés">🗑️</button>
                        <button className="btn-warning btn-icon" onClick={() => onEdit(m.id)} title="Szerkesztés">✏️</button>
                        <button className="btn-primary btn-icon" onClick={() => onScore(m.id)} title="Eredmény">🏆</button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div ref={scrollContainerRef} className="timeline-container">
            <div className="scroll-top-wrapper">
                <button 
                    className="scroll-top-btn" 
                    style={{ display: 'none' }} // Logic for showing this would need to be added to the container scroll event
                    onClick={() => scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                >
                    ⬆️ Ugrás a tetejére
                </button>
            </div>

            {Object.entries(grouped.dayGroups).map(([day, dayMatches]: [string, Match[]]) => (
                <React.Fragment key={day}>
                    <div className="day-header">{day}</div>
                    {dayMatches.map(m => renderCard(m, true))}
                </React.Fragment>
            ))}

            {grouped.waiting.length > 0 && (
                <>
                    <div className="day-header header-waiting" style={{ background: "linear-gradient(90deg, #e0a800 0%, #fd7e14 100%)", marginTop: "30px" }}>
                        🕒 IDŐPONTRA VÁRAKOZIK
                    </div>
                    {grouped.waiting.map(m => renderCard(m, false))}
                </>
            )}

            {grouped.finished.length > 0 && (
                <>
                    <div className="day-header header-finished" style={{ background: "linear-gradient(90deg, #6c757d 0%, #495057 100%)", marginTop: "50px" }}>
                        🏁 LEZÁRT MÉRKŐZÉSEK
                    </div>
                    {grouped.finished.map(m => renderCard(m, true))}
                </>
            )}

            {filtered.length === 0 && (
                <div style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                    Nincs megjeleníthető meccs ezekkel a szűrőkkel.
                </div>
            )}
        </div>
    );
}
