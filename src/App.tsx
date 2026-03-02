import React, { useState, useEffect, useMemo } from 'react';
import { db, MATCHES_COLLECTION } from './firebase';
import { collection, onSnapshot, doc, writeBatch, getDocs } from 'firebase/firestore';
import { Match, Scorer, FairPlay, ViewType } from './types';

// Components
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import MatchTimeline from './views/MatchTimeline';
import Scorers from './views/Scorers';
import FairPlayView from './views/FairPlay';
import GanttSchedule from './views/GanttSchedule';

// Modals
import EditMatchModal from './components/modals/EditMatchModal';
import ScoreModal from './components/modals/ScoreModal';
import FairPlayModal from './components/modals/FairPlayModal';
import ScheduleSelectorModal from './components/modals/ScheduleSelectorModal';

export default function App() {
    const [activeView, setActiveView] = useState<ViewType>('view-matches');
    const [allMatches, setAllMatches] = useState<Match[]>([]);
    const [pendingChanges, setPendingChanges] = useState<Map<string, Partial<Match>>>(new Map());
    const [latestSnapshot, setLatestSnapshot] = useState<Match[]>([]);
    
    // Filters
    const [filterSport, setFilterSport] = useState('all');
    const [filterTeam, setFilterTeam] = useState('all');
    const [filterDay, setFilterDay] = useState('all');

    // Modals state
    const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
    const [scoringMatchId, setScoringMatchId] = useState<string | null>(null);
    const [fairPlayClassId, setFairPlayClassId] = useState<string | null>(null);
    const [scheduleSlot, setScheduleSlot] = useState<{ location: string, hour: number, minute: number } | null>(null);

    // Global Data (Scorers & FairPlay are local for now as per original code)
    const [allScorers, setAllScorers] = useState<Scorer[]>([]);
    const [pendingScorerChanges, setPendingScorerChanges] = useState<Map<string, Partial<Scorer>>>(new Map());
    
    const [allFairPlay, setAllFairPlay] = useState<FairPlay[]>([]);
    const [pendingFairPlayChanges, setPendingFairPlayChanges] = useState<Map<string, Partial<FairPlay>>>(new Map());

    // 1. Firebase Sync
    useEffect(() => {
        const q = collection(db, MATCHES_COLLECTION);
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const matches: Match[] = [];
            querySnapshot.forEach((doc) => { matches.push(doc.data() as Match); });
            setLatestSnapshot(matches);
        });
        return () => unsubscribe();
    }, []);

    // 2. Sync local state with snapshot if no pending changes
    useEffect(() => {
        if (pendingChanges.size === 0) {
            setAllMatches(JSON.parse(JSON.stringify(latestSnapshot)));
        }
    }, [latestSnapshot, pendingChanges.size]);

    // 3. Change Tracking
    const trackChange = (id: string, changes: Partial<Match>) => {
        setAllMatches(prev => {
            const idx = prev.findIndex(m => m.id === id);
            const next = [...prev];
            if (idx > -1) {
                next[idx] = { ...next[idx], ...changes };
            } else {
                next.push(changes as Match);
            }
            return next;
        });

        setPendingChanges(prev => {
            const next = new Map(prev);
            const existing = next.get(id) || {};
            next.set(id, Object.assign({}, existing, changes));
            return next;
        });
    };

    // 4. Commit Changes
    const commitChanges = async () => {
        if (pendingChanges.size === 0) return;
        if (!confirm(`Biztosan véglegesíted a ${pendingChanges.size} db módosítást?`)) return;

        try {
            const updates = Array.from(pendingChanges.entries());
            const batchSize = 400;
            for (let i = 0; i < updates.length; i += batchSize) {
                const chunk = updates.slice(i, i + batchSize);
                const batch = writeBatch(db);
                chunk.forEach(([id, data]) => {
                    const matchRef = doc(db, MATCHES_COLLECTION, id);
                    if (data._isDeleted) {
                        batch.delete(matchRef);
                    } else {
                        batch.set(matchRef, data, { merge: true });
                    }
                });
                await batch.commit();
            }
            setPendingChanges(new Map());
            alert("✅ Sikeres mentés!");
        } catch (err: any) {
            console.error(err);
            alert("Hiba: " + err.message);
        }
    };

    const discardAndRefresh = () => {
        if (pendingChanges.size > 0 || allMatches.length !== latestSnapshot.length) {
            if (!confirm("Minden nem mentett változtatás (JSON is) törlődik! Visszaállunk a szerver állapotra.")) return;
        }
        setPendingChanges(new Map());
        setAllMatches(JSON.parse(JSON.stringify(latestSnapshot)));
    };

    const clearDatabase = async () => {
        if (!confirm("⚠️ FIGYELEM! Ez TÖRÖL MINDENT a felhőből!")) return;
        if (!confirm("🧨 BIZTOS VAGY BENNE?")) return;

        const q = collection(db, MATCHES_COLLECTION);
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            setAllMatches([]);
            setPendingChanges(new Map());
            return;
        }

        const batch = writeBatch(db);
        snapshot.docs.forEach(doc => batch.delete(doc.ref));
        await batch.commit();

        setAllMatches([]);
        setPendingChanges(new Map());
        alert("✅ Törölve.");
    };

    const exportData = () => {
        if (allMatches.length === 0) {
            alert("Nincs mit exportálni (üres a lista).");
            return;
        }
        const dataStr = JSON.stringify(allMatches, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const date = new Date();
        const fileName = `sporthet_mentes_${date.getHours()}-${date.getMinutes()}.json`;
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        link.click();
    };

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const rawData = JSON.parse(e.target?.result as string);
                if (!Array.isArray(rawData)) throw new Error("Hibás JSON");
                if (!confirm(`Betöltesz ${rawData.length} meccset?`)) return;

                rawData.forEach(match => {
                    trackChange(match.id, match);
                });
                alert(`Sikeres betöltés! ${rawData.length} meccs vár mentésre.`);
                event.target.value = "";
            } catch (err: any) { alert("Hiba: " + err.message); }
        };
        reader.readAsText(file);
    };

    return (
        <div className="flex h-screen overflow-hidden">
            <Sidebar activeView={activeView} onViewChange={setActiveView} />
            
            <div className="main-content">
                <TopBar 
                    filterSport={filterSport} setFilterSport={setFilterSport}
                    filterTeam={filterTeam} setFilterTeam={setFilterTeam}
                    filterDay={filterDay} setFilterDay={setFilterDay}
                    allMatches={allMatches}
                    onImport={handleFileSelect}
                    onExport={exportData}
                    onRefresh={discardAndRefresh}
                    onClear={clearDatabase}
                    showFilters={activeView === 'view-matches'}
                />

                <div id="view-matches" className={`view-section ${activeView === 'view-matches' ? 'active' : ''}`}>
                    <MatchTimeline 
                        matches={allMatches}
                        pendingChanges={pendingChanges}
                        filterSport={filterSport}
                        filterTeam={filterTeam}
                        filterDay={filterDay}
                        onEdit={(id) => setEditingMatchId(id)}
                        onScore={(id) => setScoringMatchId(id)}
                        onDelete={(id) => {
                            if(confirm("Biztosan törlöd ezt a mérkőzést?")) trackChange(id, { _isDeleted: true });
                        }}
                    />
                </div>

                <div id="view-lists" className={`view-section ${activeView === 'view-lists' ? 'active' : ''}`}>
                    <Scorers 
                        allScorers={allScorers} setAllScorers={setAllScorers}
                        pendingScorerChanges={pendingScorerChanges} setPendingScorerChanges={setPendingScorerChanges}
                    />
                </div>

                <div id="view-fairplay" className={`view-section ${activeView === 'view-fairplay' ? 'active' : ''}`}>
                    <FairPlayView 
                        allFairPlay={allFairPlay} setAllFairPlay={setAllFairPlay}
                        pendingFairPlayChanges={pendingFairPlayChanges} setPendingFairPlayChanges={setPendingFairPlayChanges}
                        onOpenModal={(className) => setFairPlayClassId(className)}
                    />
                </div>

                <div id="view-slots" className={`view-section ${activeView === 'view-slots' ? 'active' : ''}`}>
                    <GanttSchedule 
                        allMatches={allMatches}
                        pendingChanges={pendingChanges}
                        onEdit={(id) => setEditingMatchId(id)}
                        onSlotClick={(location, hour, minute) => setScheduleSlot({ location, hour, minute })}
                    />
                </div>

                <div className="floating-actions">
                    <button className="fab-btn btn-new" onClick={() => setEditingMatchId("new_" + Date.now())}>➕ Új Meccs</button>
                    <button 
                        id="saveBtn" 
                        className={`fab-btn btn-save ${pendingChanges.size > 0 ? 'has-changes' : ''}`} 
                        onClick={commitChanges}
                        disabled={pendingChanges.size === 0}
                    >
                        {pendingChanges.size > 0 ? `💾 MENTÉS (${pendingChanges.size})` : "☁️ Nincs változás"}
                    </button>
                </div>
            </div>

            {/* Modals */}
            {editingMatchId && (
                <EditMatchModal 
                    id={editingMatchId}
                    allMatches={allMatches}
                    onClose={() => setEditingMatchId(null)}
                    onSave={(id, data) => { trackChange(id, data); setEditingMatchId(null); }}
                    onDelete={(id) => { trackChange(id, { _isDeleted: true }); setEditingMatchId(null); }}
                />
            )}

            {scoringMatchId && (
                <ScoreModal 
                    id={scoringMatchId}
                    allMatches={allMatches}
                    onClose={() => setScoringMatchId(null)}
                    onSave={(id, data, promoteData) => {
                        trackChange(id, data);
                        if (promoteData) trackChange(promoteData.id, promoteData.changes);
                        setScoringMatchId(null);
                    }}
                />
            )}

            {fairPlayClassId && (
                <FairPlayModal 
                    className={fairPlayClassId}
                    allFairPlay={allFairPlay}
                    onClose={() => setFairPlayClassId(null)}
                    onSave={(className, data) => {
                        setAllFairPlay(prev => prev.map(x => x.className === className ? { ...x, ...data } : x));
                        setPendingFairPlayChanges(prev => new Map(prev).set(className, data));
                        setFairPlayClassId(null);
                    }}
                />
            )}

            {scheduleSlot && (
                <ScheduleSelectorModal 
                    slot={scheduleSlot}
                    allMatches={allMatches}
                    onClose={() => setScheduleSlot(null)}
                    onSelectMatch={(matchId) => {
                        trackChange(matchId, { 
                            location: scheduleSlot.location, 
                            startTime: `${allMatches.find(m => m.id === matchId)?.startTime?.split('T')[0] || new Date().toISOString().split('T')[0]}T${scheduleSlot.hour.toString().padStart(2, '0')}:${scheduleSlot.minute.toString().padStart(2, '0')}`
                        });
                        setScheduleSlot(null);
                    }}
                    onCreateNew={() => {
                        const newId = "new_" + Date.now();
                        setEditingMatchId(newId);
                        // We'll need to pass the slot info to the EditMatchModal somehow, 
                        // or just set it after opening. For now, let's just open the modal.
                        setScheduleSlot(null);
                    }}
                />
            )}
        </div>
    );
}
