import React, { useState, useMemo, useEffect } from 'react';
import { Match } from '../types';

interface GanttScheduleProps {
    allMatches: Match[];
    pendingChanges: Map<string, Partial<Match>>;
    onEdit: (id: string) => void;
    onSlotClick: (location: string, hour: number, minute: number) => void;
}

export default function GanttSchedule({ allMatches, pendingChanges, onEdit, onSlotClick }: GanttScheduleProps) {
    const [selectedDate, setSelectedDate] = useState<string>(() => {
        if (allMatches.length === 0) return new Date().toISOString().split('T')[0];
        let minDateStr: string | null = null;
        allMatches.forEach(m => {
            if(m.startTime && m.startTime.includes('T')) {
                if(!minDateStr || m.startTime < minDateStr) minDateStr = m.startTime;
            }
        });
        return minDateStr ? minDateStr.split('T')[0] : new Date().toISOString().split('T')[0];
    });

    const LABEL_WIDTH = 150;
    const [pixelsPerMinute, setPixelsPerMinute] = useState(2.5);

    const locations = useMemo(() => {
        const locs = [...new Set(allMatches.map(m => m.location || "Ismeretlen"))];
        locs.sort((a, b) => {
            if (a === "Ismeretlen") return 1;
            if (b === "Ismeretlen") return -1;
            return a.localeCompare(b);
        });
        return locs;
    }, [allMatches]);

    const dailyMatches = useMemo(() => {
        return allMatches.filter(m => m.startTime && m.startTime.startsWith(selectedDate) && !m._isDeleted);
    }, [allMatches, selectedDate]);

    const { startHour, endHour } = useMemo(() => {
        if (dailyMatches.length === 0) return { startHour: 8, endHour: 20 };
        const times = dailyMatches.map(m => {
            const s = new Date(m.startTime);
            const e = m.endTime ? new Date(m.endTime) : new Date(s.getTime() + 45*60000);
            return { s: s.getHours(), e: e.getHours() + (e.getMinutes() > 0 ? 1 : 0) };
        });
        return { 
            startHour: Math.max(0, Math.min(...times.map(t=>t.s)) - 1), 
            endHour: Math.min(24, Math.max(...times.map(t=>t.e)) + 1) 
        };
    }, [dailyMatches]);

    useEffect(() => {
        const wrapper = document.getElementById('ganttWrapper');
        if (wrapper) {
            const availableWidth = wrapper.clientWidth - LABEL_WIDTH;
            const totalMinutes = (endHour - startHour) * 60;
            setPixelsPerMinute(Math.max(0.1, availableWidth / totalMinutes));
        }
    }, [startHour, endHour]);

    const dayButtons = useMemo(() => {
        let anchor = new Date(selectedDate);
        const day = anchor.getDay();
        const diff = anchor.getDate() - day + (day === 0 ? -6 : 1); 
        const monday = new Date(anchor.setDate(diff));
        
        const days = [];
        const dayNames = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek"];
        for (let i = 0; i < 5; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const dateStr = d.toISOString().split('T')[0];
            const hasMatch = allMatches.some(m => m.startTime && m.startTime.startsWith(dateStr) && !m._isDeleted);
            days.push({ name: dayNames[i], date: dateStr, hasMatch });
        }
        return days;
    }, [selectedDate, allMatches]);

    const getSportColor = (sportName: string) => {
        if (!sportName) return "#6c757d"; 
        const colorPalette = ["#28a745", "#fd7e14", "#6f42c1", "#e83e8c", "#007bff", "#dc3545", "#17a2b8", "#20c997", "#d63384", "#6610f2", "#8540f5", "#3d8bfd"];
        let hash = 0;
        for (let i = 0; i < sportName.length; i++) { hash = sportName.charCodeAt(i) + ((hash << 5) - hash); }
        const index = Math.abs(hash) % colorPalette.length;
        return colorPalette[index];
    };

    const handleRowClick = (e: React.MouseEvent, loc: string) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left - LABEL_WIDTH;
        if (x < 0) return;
        const minutes = x / pixelsPerMinute;
        const clickedHour = startHour + Math.floor(minutes / 60);
        const clickedMinute = Math.floor(minutes % 60);
        const roundedMinute = Math.round(clickedMinute / 15) * 15;
        const finalHour = roundedMinute === 60 ? clickedHour + 1 : clickedHour;
        const finalMinute = roundedMinute === 60 ? 0 : roundedMinute;
        onSlotClick(loc, finalHour, finalMinute);
    };

    return (
        <div className="panel">
            <div className="panel-header-flex">
                <h2>📅 Időpont Foglaltság</h2>
                <div className="header-controls">
                    <div className="day-selector">
                        {dayButtons.map(d => (
                            <button key={d.date} className={`day-btn ${d.date === selectedDate ? 'active' : ''}`} onClick={() => setSelectedDate(d.date)}>
                                {d.name} <span>{new Date(d.date).getMonth()+1}.{new Date(d.date).getDate()}{d.hasMatch ? ' •' : ''}</span>
                            </button>
                        ))}
                    </div>
                    <button className="btn-tool" onClick={() => setSelectedDate(selectedDate)} title="Frissítés">🔄</button>
                </div>
            </div>
            
            <div id="ganttWrapper" className="gantt-wrapper">
                <div className="gantt-container" style={{ width: '100%', overflowX: 'hidden' }}>
                    <div className="gantt-timeline-header">
                        <div style={{ width: LABEL_WIDTH, flexShrink: 0, background: '#f8f9fa', borderRight: '2px solid #dee2e6', height: '100%', boxSizing: 'border-box' }}></div>
                        {Array.from({ length: endHour - startHour }).map((_, i) => {
                            const h = startHour + i;
                            const left = LABEL_WIDTH + (h - startHour) * 60 * pixelsPerMinute;
                            return (
                                <React.Fragment key={h}>
                                    <div className="time-marker" style={{ left, fontWeight: 'bold' }}>{h}:00</div>
                                    <div className="time-marker" style={{ left: left + (30 * pixelsPerMinute), fontSize: '10px', opacity: 0.5, borderLeft: '1px dashed #dee2e6' }}>{h}:30</div>
                                </React.Fragment>
                            );
                        })}
                    </div>

                    {locations.map(loc => {
                        const refMatch = dailyMatches.find(m => m.location === loc) || allMatches.find(m => m.location === loc);
                        const sportColor = refMatch ? getSportColor(refMatch.sport) : "#f8f9fa";
                        const textColor = refMatch ? "#fff" : "#495057";

                        return (
                            <div key={loc} className="gantt-row" onClick={(e) => handleRowClick(e, loc)}>
                                <div className="gantt-label" style={{ backgroundColor: sportColor, color: textColor }}>{loc}{refMatch?.sport ? ` (${refMatch.sport})` : ''}</div>
                                {Array.from({ length: endHour - startHour }).map((_, i) => {
                                    const l = LABEL_WIDTH + i * 60 * pixelsPerMinute;
                                    return (
                                        <React.Fragment key={i}>
                                            <div className="grid-line major" style={{ left: l }}></div>
                                            <div className="grid-line" style={{ left: l + (30 * pixelsPerMinute) }}></div>
                                        </React.Fragment>
                                    );
                                })}

                                {dailyMatches.filter(m => m.location === loc).map(m => {
                                    const mStart = new Date(m.startTime);
                                    const startDiffMinutes = (mStart.getHours() - startHour) * 60 + mStart.getMinutes();
                                    const durationMinutes = m.endTime ? (new Date(m.endTime).getTime() - mStart.getTime()) / 60000 : 45;
                                    const leftPos = LABEL_WIDTH + (startDiffMinutes * pixelsPerMinute);
                                    const widthPx = Math.max(15, durationMinutes) * pixelsPerMinute;
                                    const score = (m.scoreA !== null && m.scoreB !== null) ? `(${m.scoreA}-${m.scoreB})` : "";

                                    return (
                                        <div 
                                            key={m.id}
                                            className={`gantt-event ${m.isFinished ? 'finished' : ''} ${pendingChanges.has(m.id) ? 'unsaved-change' : ''}`}
                                            style={{ left: leftPos, width: widthPx, borderLeftColor: getSportColor(m.sport) }}
                                            onClick={(e) => { e.stopPropagation(); onEdit(m.id); }}
                                            title={`${m.teamA} vs ${m.teamB}`}
                                        >
                                            <div className="event-info">
                                                <strong>{m.teamA} vs {m.teamB}</strong>
                                                <span className="event-time-hint">{mStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} {score}</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        );
                    })}
                </div>
            </div>

            <div style={{ marginTop: '8px', fontSize: '13px', color: '#666' }}>
                ℹ️ Kattints a sávra (üres helyre) új meccs felvételéhez!
            </div>
        </div>
    );
}
