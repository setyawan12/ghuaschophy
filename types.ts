
import type { Timestamp } from 'firebase/firestore';

export enum DataType {
  Utama = 'Utama',
  Cadangan = 'Cadangan'
}

export interface DataItem {
  number: string;
  name: string;
  type: DataType;
}

export interface HistoryItem extends DataItem {
  id: string; // Unique client-side ID for React keys
  timestamp: Timestamp;
}

export interface LimitedNik {
  id: string; // Firestore document ID
  number: string;
  name: string;
  timestamp: Timestamp;
}

export interface EntryLog extends DataItem {
  timestamp: Timestamp;
}

export interface EntryCount {
  number: string;
  name: string;
  count: number;
}

export interface ToastMessage {
  message: string;
  type: 'success' | 'error' | 'info';
}
