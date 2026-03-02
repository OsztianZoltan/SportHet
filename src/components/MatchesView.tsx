import React, { useState, useEffect } from 'react';
import { Match } from '../types';
import { getSportColor } from '../utils/colors';

interface MatchesViewProps {
  matches: Match[];
  filters: {
    sport: string;
    team: string;
    day: string;
  };
  pendingChanges: Map<string, any>;
  lastEditedId: string | null;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onScore: (id: string) => void;
}

const MatchesView: React.FC<MatchesViewProps> = ({
  matches,
  filters,
  pendingChanges,
  lastEditedId,
  onEdit,
  onDelete,
  onScore
}) => {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = (e: any) => {
      setShowScrollTop(e.target.scrollTop > 300);
    };
    const container = document.getElementById('view-matches');
    container?.addEventListener('scroll', handleScroll);
    return () => container?.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    const container = document.getElementById('view-matches');
    container?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtering Logic
  const filtered = matches.filter(m => {
    if (m._isDeleted) return false;
    if (filters.sport !== 'all' && m.sport !== filters.sport) return false;
    if (filters.team !== 'all' && m.teamA !== filters.team && m.teamB !== filters.team) return false;
    return true;
  });

  // Bucketing
  let active: Match[] = [];
  let waiting: Match[] = [];
  let finished: Match[] = [];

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

  const renderMatchCard = (m: Match, isTimeValid: boolean) => {
    const dateObj = m.startTime ? new Date(m.startTime) : null;
    const timeStr = (isTimeValid && dateObj) ? dateObj.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' }) : "--:--";

    if (filters.day !== 'all') {
      if (filters.day === "Időpontra várakozik" && isTimeValid) return null;
      if (filters.day !== "Időpontra várakozik") {
        if (!isTimeValid || !dateObj) return null;
        let dName = dateObj.toLocaleDateString('hu-HU', { weekday: 'long' });
        dName = dName.charAt(0).toUpperCase() + dName.slice(1);
        if (dName !== filters.day) return null;
      }
    }

    const sportColor = getSportColor(m.sport);
    const isPending = pendingChanges.has(m.id);
    const isLastEdited = lastEditedId === m.id;
    const isManual = m.id.startsWith("new_");

    return (
      <div 
        key={m.id}
        id={`match-card-${m.id}`}
        className={`bg-white rounded-[10px] p-[15px_20px] mb-3 flex items-center justify-between shadow-[0_2px_5px_rgba(0,0,0,0.05)] border-l-[6px] transition-all hover:translate-y-[-2px] hover:shadow-[0_5px_15px_rgba(0,0,0,0.1)] scroll-mt-[140px] ${m.isFinished ? 'opacity-90 bg-[repeating-linear-gradient(135deg,#fff,#fff_6px,#e4e4e4_6px,#e4e4e4_10px)] border-[#ccc]' : ''} ${isPending ? 'border-[#ffc107] bg-[#fff3cd]' : ''} ${isLastEdited ? 'animate-[highlightPulse_1.5s_ease-out] z-50 relative' : ''}`}
        style={{ borderLeftColor: m.isFinished ? '#ccc' : sportColor }}
      >
        <div className="flex items-center w-full">
          <div className="text-center min-w-[80px] mr-5 border-r border-[#eee] pr-[15px]">
            <div className="text-[18px] font-extrabold text-[#333]">{timeStr}</div>
            <div className="text-[11px] text-[#777] uppercase mt-1 font-semibold">{m.location || "-"}</div>
          </div>
          <div className="grow">
            <div className="text-[18px] font-bold text-[#222] mb-1">
              {m.teamA} vs {m.teamB} {m.scoreA !== null && m.scoreB !== null && <span className="font-extrabold text-[#d63384] ml-[10px] text-[20px]">{m.scoreA} - {m.scoreB}</span>}
            </div>
            <div className="text-[13px] text-[#666] flex gap-[10px] items-center flex-wrap">
              {isManual && <span className="badge bg-[#fff3cd] text-[#856404] border border-[#ffeeba]">✋ Kézi</span>}
              <span className="badge">{m.sport}</span>
              <span className="badge">{m.round}</span>
              <span className={`badge ${isPending ? 'bg-[#ffc107] text-[#856404]' : ''}`}>
                {m.isFinished ? "✅ Lezárva" : isTimeValid ? (m.teamA === "TBD" ? "🔒 Várakozó" : "⏳ Aktív") : "📅 Tervezés alatt"}
                {isPending && " (Nincs mentve!)"}
              </span>
            </div>
          </div>
          <div className="flex gap-2 ml-[15px]">
            <button className="btn-danger w-10 h-10 flex items-center justify-center rounded-md" onClick={() => onDelete(m.id)} title="Törlés">🗑️</button>
            <button className="btn-warning w-10 h-10 flex items-center justify-center rounded-md" onClick={() => onEdit(m.id)} title="Szerkesztés">✏️</button>
            <button className="btn-primary w-10 h-10 flex items-center justify-center rounded-md" onClick={() => onScore(m.id)} title="Eredmény">🏆</button>
          </div>
        </div>
      </div>
    );
  };

  const renderTimeline = () => {
    if (matches.length === 0) {
      return (
        <div className="text-center p-[50px] text-[#666]">
          <h2 className="text-2xl font-bold">Az adatbázis üres.</h2>
          <p>Importálj JSON-t vagy adj hozzá új meccset!</p>
        </div>
      );
    }

    const elements: React.ReactNode[] = [];
    let currentDayHeader = "";

    active.forEach(m => {
      const card = renderMatchCard(m, true);
      if (!card) return;

      const dateObj = new Date(m.startTime);
      const dateStr = dateObj.toLocaleDateString('hu-HU', { weekday: 'long', month: 'long', day: 'numeric' });
      const fullDateHeader = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);

      if (fullDateHeader !== currentDayHeader) {
        currentDayHeader = fullDateHeader;
        elements.push(
          <div key={`header-${fullDateHeader}`} className="bg-gradient-to-r from-[#343a40] to-[#495057] text-white p-[12px_20px] rounded-lg mt-[30px] mb-[15px] text-[16px] font-bold tracking-[0.5px] shadow-[0_2px_5px_rgba(0,0,0,0.2)]">
            {currentDayHeader}
          </div>
        );
      }
      elements.push(card);
    });

    if (waiting.length > 0) {
      const waitingCards = waiting.map(m => renderMatchCard(m, false)).filter(Boolean);
      if (waitingCards.length > 0) {
        elements.push(
          <div key="header-waiting" className="bg-gradient-to-r from-[#e0a800] to-[#fd7e14] text-white p-[12px_20px] rounded-lg mt-[30px] mb-[15px] text-[16px] font-bold tracking-[0.5px] shadow-[0_2px_5px_rgba(0,0,0,0.2)]">
            🕒 IDŐPONTRA VÁRAKOZIK
          </div>
        );
        elements.push(...waitingCards);
      }
    }

    if (finished.length > 0) {
      const finishedCards = finished.map(m => renderMatchCard(m, true)).filter(Boolean);
      if (finishedCards.length > 0) {
        elements.push(
          <div key="header-finished" className="bg-gradient-to-r from-[#6c757d] to-[#495057] text-white p-[12px_20px] rounded-lg mt-[50px] mb-[15px] text-[16px] font-bold tracking-[0.5px] shadow-[0_2px_5px_rgba(0,0,0,0.2)]">
            🏁 LEZÁRT MÉRKŐZÉSEK
          </div>
        );
        elements.push(...finishedCards);
      }
    }

    if (elements.length === 0) {
      return <div className="text-center p-[30px] text-[#888]">Nincs megjeleníthető meccs ezekkel a szűrőkkel.</div>;
    }

    return elements;
  };

  return (
    <div id="view-matches" className="flex flex-col grow overflow-y-auto relative">
      <div className="sticky top-[15px] h-0 overflow-visible z-[500] text-center pointer-events-none">
        {showScrollTop && (
          <button 
            className="pointer-events-auto bg-[rgba(108,117,125,0.5)] text-white border-none rounded-[20px] p-[6px_16px] text-[13px] font-semibold cursor-pointer backdrop-blur-[3px] transition-all hover:bg-[rgba(108,117,125,0.8)] shadow-[0_2px_4px_rgba(0,0,0,0.1)]"
            onClick={scrollToTop}
          >
            ⬆️ Ugrás a tetejére
          </button>
        )}
      </div>

      <div className="max-w-[900px] mx-auto w-full p-5 pb-[120px]">
        {renderTimeline()}
      </div>
    </div>
  );
};

export default MatchesView;
