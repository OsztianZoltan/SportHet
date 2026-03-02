export interface Match {
  id: string;
  sport: string;
  round: string;
  teamA: string;
  teamB: string;
  location: string;
  scoreA: number | null;
  scoreB: number | null;
  startTime: string;
  endTime: string;
  isFinished: boolean;
  nextMatchId?: string;
  nextMatchSlot?: string;
  _isDeleted?: boolean;
}

export interface Scorer {
  id: string;
  name: string;
  className: string;
  goals: number;
  _deleted?: boolean;
}

export interface FairPlayHistoryItem {
  points: number;
  category?: string;
  reason?: string;
  at: string;
  type?: 'penalty' | 'reward';
  mode?: string;
}

export interface FairPlay {
  className: string;
  points: number;
  excluded: boolean;
  updatedAt: string;
  penaltyHistory: FairPlayHistoryItem[];
  rewardHistory: FairPlayHistoryItem[];
  lastChange?: number;
  lastType?: string;
  lastCategory?: string;
  lastReason?: string;
}

export type ViewType = 'view-matches' | 'view-lists' | 'view-fairplay' | 'view-slots';
