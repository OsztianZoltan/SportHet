import React, { useState, useEffect, useRef } from 'react';
import { Match } from '../types';
import { getSportColor } from '../utils/colors';

interface SlotsViewProps {
  matches: Match[];
  onEdit: (id: string) => void;
  onNewAtSlot: (location: string, hour: number, minute: number) => void;
  onSelectUnscheduled: (location: string, hour: number, minute: number, duration: number) => void;
}

const LABEL_WIDTH = 150;

const SlotsView: React.FC<SlotsViewProps> = ({
  matches,
  onEdit,
  onNewAtSlot,
  onSelectUnscheduled
}) => {
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [pixelsPerMinute, setPixelsPerMinute] = useState(2.5);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!selectedDate) {
      const earliest = getEarliestDate();
      setSelectedDate(earliest);
    }
  }, [matches]);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        const wrapperWidth = containerRef.current.clientWidth || 1000;
        const availableWidth = wrapperWidth - LABEL_WIDTH;
        
        const { startHour, endHour } = getDayRange();
        const totalMinutes = (endHour - startHour) * 60;
        setPixelsPerMinute(Math.max(0.1, availableWidth / totalMinutes));
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [selectedDate, matches]);

  const getEarliestDate = () => {
    const validMatches = matches.filter(m => !m._isDeleted && m.startTime && m.startTime.includes('T'));
    if (validMatches.length === 0) return new Date().toISOString().split('T')[0];
    const sorted = [...validMatches].sort((a, b) => a.startTime.localeCompare(b.startTime));
    return sorted[0].startTime.split('T')[0];
  };

  const getDayRange = () => {
    const dailyMatches = matches.filter(m => !m._isDeleted && m.startTime && m.startTime.startsWith(selectedDate));
    if (dailyMatches.length === 0) return { startHour: 8, endHour: 20 };

    const times = dailyMatches.map(m => {
      const s = new Date(m.startTime);
      const e = m.endTime ? new Date(m.endTime) : new Date(s.getTime() + 45 * 60000);
      return { s: s.getHours(), e: e.getHours() + (e.getMinutes() > 0 ? 1 : 0) };
    });

    const minStart = Math.min(...times.map(t => t.s));
    const maxEnd = Math.max(...times.map(t => t.e));

    return {
      startHour: Math.max(0, minStart - 1),
      endHour: Math.min(24, maxEnd + 1)
    };
  };

  const { startHour, endHour } = getDayRange();

  const handleGanttClick = (e: React.MouseEvent, location: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left - LABEL_WIDTH;
    if (x < 0) return;

    const minutes = x / pixelsPerMinute;
    const clickedHour = startHour + Math.floor(minutes / 60);
    const clickedMinute = Math.floor(minutes % 60);
    
    const roundedMinute = Math.round(clickedMinute / 15) * 15;
    const finalHour = roundedMinute === 60 ? clickedHour + 1 : clickedHour;
    const finalMinute = roundedMinute === 60 ? 0 : roundedMinute;

    // Check for unscheduled matches for this sport/location
    const refMatch = matches.find(m => m.location === location);
    const sport = refMatch?.sport || "";
    
    let duration = 45;
    if (sport) {
      const example = matches.find(m => m.sport === sport && m.endTime && m.startTime);
      if (example) {
        const s = new Date(example.startTime).getTime();
        const e = new Date(example.endTime).getTime();
        duration = Math.round((e - s) / 60000);
      }
    }

    const hasUnscheduled = matches.some(m => {
      if (m._isDeleted || m.isFinished) return false;
      const hasTime = m.startTime && !isNaN(new Date(m.startTime).getTime());
      if (hasTime) return false;
      if (m.location && m.location !== "") return m.location === location;
      if (sport && m.sport === sport) return true;
      return false;
    });

    if (hasUnscheduled) {
      onSelectUnscheduled(location, finalHour, finalMinute, duration);
    } else {
      onNewAtSlot(location, finalHour, finalMinute);
    }
  };

  const renderDayButtons = () => {
    let anchor = new Date(selectedDate);
    if (isNaN(anchor.getTime())) anchor = new Date(getEarliestDate());
    
    const day = anchor.getDay();
    const diff = anchor.getDate() - day + (day === 0 ? -6 : 1); 
    const monday = new Date(anchor.setDate(diff));
    
    const dayNames = ["Hétfő", "Kedd", "Szerda", "Csütörtök", "Péntek"];
    return (
      <div className="flex gap-[5px] bg-[#e9ecef] p-1 rounded-[25px] items-center">
        {dayNames.map((name, i) => {
          const d = new Date(monday);
          d.setDate(monday.getDate() + i);
          const dateStr = d.toISOString().split('T')[0];
          const isActive = dateStr === selectedDate;
          const hasMatch = matches.some(m => !m._isDeleted && m.startTime && m.startTime.startsWith(dateStr));

          return (
            <button 
              key={dateStr}
              className={`p-[6px_14px] border-none rounded-[20px] cursor-pointer text-[13px] font-semibold transition-all flex flex-col items-center leading-[1.1] ${isActive ? 'bg-white text-[#0d6efd] shadow-[0_2px_5px_rgba(0,0,0,0.1)]' : 'bg-transparent text-[#6c757d] hover:bg-[rgba(255,255,255,0.6)] hover:text-[#495057]'}`}
              onClick={() => setSelectedDate(dateStr)}
            >
              {name} <span className="text-[10px] opacity-70 font-normal">{d.getMonth() + 1}.{d.getDate()}{hasMatch ? ' •' : ''}</span>
            </button>
          );
        })}
      </div>
    );
  };

    const locations = [...new Set(matches.map(m => m.location || "Ismeretlen"))].sort((a, b) => {
      const sa = a as string;
      const sb = b as string;
      if (sa === "Ismeretlen") return 1;
      if (sb === "Ismeretlen") return -1;
      return sa.localeCompare(sb);
    });

  const dailyMatches = matches.filter(m => !m._isDeleted && m.startTime && m.startTime.startsWith(selectedDate));

  return (
    <div className="bg-white rounded-xl p-5 m-5 shadow-[0_2px_10px_rgba(0,0,0,0.05)] grow flex flex-col overflow-hidden">
      <div className="flex justify-between items-center border-b-2 border-[#f0f2f5] pb-[15px] mb-[10px] shrink-0">
        <h2 className="m-0 text-xl font-bold text-[#333]">📅 Időpont Foglaltság</h2>
        <div className="flex gap-[10px] items-center">
          {renderDayButtons()}
          <button className="w-10 h-10 bg-[#e9ecef] text-[#495057] rounded-full flex items-center justify-center text-[20px] hover:bg-[#dee2e6] hover:scale-110 transition-all" onClick={() => {}} title="Frissítés">🔄</button>
        </div>
      </div>
      
      <div ref={containerRef} className="grow overflow-auto border border-[#ddd] rounded-lg bg-white relative">
        <div className="relative min-w-full">
          {/* Header */}
          <div className="h-[45px] bg-[#f8f9fa] text-[#495057] sticky top-0 z-50 flex items-center border-b-2 border-[#dee2e6]">
            <div className="w-[150px] shrink-0 bg-[#f8f9fa] border-r-2 border-[#dee2e6] h-full box-border"></div>
            {Array.from({ length: endHour - startHour }).map((_, i) => {
              const h = startHour + i;
              const left = (h - startHour) * 60 * pixelsPerMinute;
              return (
                <React.Fragment key={h}>
                  <div className="absolute top-0 h-full border-l border-[#dee2e6] text-[12px] pl-1.5 leading-[45px] font-semibold pointer-events-none whitespace-nowrap" style={{ left: LABEL_WIDTH + left }}>
                    {h}:00
                  </div>
                  <div className="absolute top-0 h-full border-l border-dashed border-[#dee2e6] text-[10px] opacity-50 pl-1.5 leading-[45px] font-normal pointer-events-none whitespace-nowrap" style={{ left: LABEL_WIDTH + left + (30 * pixelsPerMinute) }}>
                    {h}:30
                  </div>
                </React.Fragment>
              );
            })}
          </div>

          {/* Rows */}
          {locations.map(l => {
            const loc = l as string;
            const rowMatches = dailyMatches.filter(m => m.location === loc);
            const refMatch = matches.find(m => m.location === loc);
            const sportColor = refMatch ? getSportColor(refMatch.sport) : "#f8f9fa";
            const sportName = refMatch?.sport ? ` (${refMatch.sport})` : "";

            return (
              <div 
                key={loc} 
                className="h-[60px] border-b border-[#dee2e6] relative bg-[#eef2f7] hover:bg-[#f1f8ff] transition-colors"
                onClick={(e) => handleGanttClick(e, loc)}
              >
                <div className="absolute left-0 sticky z-40 w-[150px] h-full bg-[#f8f9fa] border-r-2 border-[#dee2e6] flex items-center pl-2.5 font-bold text-[12px] text-[#495057] shadow-[2px_0_5px_rgba(0,0,0,0.05)] uppercase box-border" style={{ backgroundColor: sportColor, color: '#fff' }}>
                  {loc}{sportName}
                </div>

                {/* Grid Lines */}
                {Array.from({ length: endHour - startHour }).map((_, i) => {
                  const h = startHour + i;
                  const l = (h - startHour) * 60 * pixelsPerMinute;
                  return (
                    <React.Fragment key={h}>
                      <div className="absolute top-0 bottom-0 border-l border-[#dee2e6] pointer-events-none z-[1]" style={{ left: LABEL_WIDTH + l }}></div>
                      <div className="absolute top-0 bottom-0 border-l border-dashed border-[#d1d5db] pointer-events-none z-[1]" style={{ left: LABEL_WIDTH + l + (30 * pixelsPerMinute) }}></div>
                    </React.Fragment>
                  );
                })}

                {/* Events */}
                {rowMatches.map(m => {
                  const mStart = new Date(m.startTime);
                  const startDiffMinutes = (mStart.getHours() - startHour) * 60 + mStart.getMinutes();
                  let durationMinutes = 45;
                  if (m.endTime) {
                    durationMinutes = (new Date(m.endTime).getTime() - mStart.getTime()) / 60000;
                  }
                  if (durationMinutes < 15) durationMinutes = 15;

                  const leftPos = LABEL_WIDTH + (startDiffMinutes * pixelsPerMinute);
                  const widthPx = durationMinutes * pixelsPerMinute;
                  const mColor = getSportColor(m.sport);

                  return (
                    <div 
                      key={m.id}
                      className={`absolute top-1 bottom-1 bg-white border border-[#dee2e6] border-l-4 rounded p-[4px_6px] text-[11px] leading-[1.2] shadow-[0_2px_4px_rgba(0,0,0,0.15)] cursor-pointer overflow-hidden whitespace-nowrap text-ellipsis z-10 box-border ${m.isFinished ? 'bg-[repeating-linear-gradient(135deg,#f8f9fa,#f8f9fa_5px,#e9ecef_5px,#e9ecef_10px)] border-l-[#6c757d] text-[#6c757d]' : ''}`}
                      style={{ left: leftPos, width: widthPx, borderLeftColor: mColor }}
                      onClick={(e) => { e.stopPropagation(); onEdit(m.id); }}
                      title={`${m.teamA} vs ${m.teamB} (${durationMinutes} perc)`}
                    >
                      <div className="overflow-hidden text-ellipsis">
                        <strong className="block text-[11px] mb-px overflow-hidden text-ellipsis">{m.teamA} vs {m.teamB}</strong>
                        <span className="text-[10px] opacity-70">{mStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-2 text-[13px] text-[#666]">
        ℹ️ Kattints a sávra (üres helyre) új meccs felvételéhez!
      </div>
    </div>
  );
};

export default SlotsView;
