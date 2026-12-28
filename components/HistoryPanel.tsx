
import React from 'react';
import type { HistoryItem } from '../types';
import { TrashIcon, ExclamationTriangleIcon, ClockIcon } from './Icons';
import { DataType } from '../types';

interface HistoryPanelProps {
    history: HistoryItem[];
    onDelete: (id: string) => void;
    onFail: (item: HistoryItem) => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, onDelete, onFail }) => {
    return (
        <div className="flex-grow overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
            {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400">
                    <ClockIcon className="h-10 w-10 mb-2 opacity-20" />
                    <p className="text-sm font-medium">Belum ada riwayat</p>
                </div>
            ) : (
                <ul className="space-y-3">
                    {history.map((item) => (
                        <li
                            key={item.id}
                            className="flex items-center justify-between bg-white border border-slate-100 p-3 rounded-xl hover:border-sky-100 hover:shadow-sm transition-all group"
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-xs font-black text-slate-800 font-mono tracking-tight">{item.number}</p>
                                <p className="text-[10px] font-bold text-slate-400 truncate uppercase mt-0.5">{item.name}</p>
                            </div>
                            <div className="flex items-center ml-3 gap-1">
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full mr-1 uppercase tracking-tighter ${item.type === DataType.Utama ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'}`}>
                                    {item.type}
                                </span>
                                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button
                                        onClick={() => onFail(item)}
                                        className="text-slate-300 hover:text-rose-500 p-1.5 rounded-lg hover:bg-rose-50 transition-all"
                                        title="Tandai Gagal/Limit"
                                    >
                                        <ExclamationTriangleIcon className="h-4 w-4" />
                                    </button>
                                    <button
                                        onClick={() => onDelete(item.id)}
                                        className="text-slate-300 hover:text-sky-500 p-1.5 rounded-lg hover:bg-sky-50 transition-all"
                                        title="Hapus & Kembalikan"
                                    >
                                        <TrashIcon className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

// FIX: Removed duplicate 'export' keyword.
export default HistoryPanel;
