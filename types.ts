export enum AppStatus {
  IDLE = 'IDLE',
  PLANNING = 'PLANNING',
  EXECUTING = 'EXECUTING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface GeneratedPlan {
  concept: string;
  uiStrategy: string;
  technicalStack: string;
}

export interface LogEntry {
  id: string;
  type: 'info' | 'success' | 'error' | 'plan';
  message: string;
  details?: GeneratedPlan;
  timestamp: number;
}

export interface HistoryItem {
  id: string;
  prompt: string;
  image?: string; // base64 of the sketch/input
  code: string;
  plan: GeneratedPlan;
  timestamp: number;
}

export interface GenerationState {
  status: AppStatus;
  plan: GeneratedPlan | null;
  code: string | null;
  logs: LogEntry[];
  error?: string;
}
