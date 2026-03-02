import React from 'react';
import { ViewType } from '../types';

interface SidebarProps {
    activeView: ViewType;
    onViewChange: (view: ViewType) => void;
}

export default function Sidebar({ activeView, onViewChange }: SidebarProps) {
    return (
        <div className="sidebar">
            <div className="sidebar-header">🏆 Sporthét Admin</div>
            
            <div 
                className={`nav-item ${activeView === 'view-matches' ? 'active' : ''}`} 
                onClick={() => onViewChange('view-matches')}
            >
                <span className="nav-icon">⚽</span> Mérkőzések
            </div>
            
            <div 
                className={`nav-item ${activeView === 'view-lists' ? 'active' : ''}`} 
                onClick={() => onViewChange('view-lists')}
            >
                <span className="nav-icon">🏆</span> Gólkirály
            </div>

            <div 
                className={`nav-item ${activeView === 'view-fairplay' ? 'active' : ''}`} 
                onClick={() => onViewChange('view-fairplay')}
            >
                <span className="nav-icon">🤝</span> Fair play
            </div>

            <div 
                className={`nav-item ${activeView === 'view-slots' ? 'active' : ''}`} 
                onClick={() => onViewChange('view-slots')}
            >
                <span className="nav-icon">📅</span> Üres időpontok
            </div>
            
            <div style={{ marginTop: 'auto', fontSize: '12px', color: '#666', textAlign: 'center', opacity: 0.5 }}>
                v2.0 Beta
            </div>
        </div>
    );
}
