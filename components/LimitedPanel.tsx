
import React from 'react';
import type { LimitedNik } from '../types';
import { TrashIcon, NoSymbolIcon } from './Icons';

interface LimitedPanelProps {
    limitedNiks: LimitedNik[];
    onDelete: (id: string) => void;
}

const LimitedPanel: React.FC<LimitedPanelProps> = ({ limitedNiks, onDelete }) => {
    return (
        <div className="card p-5 flex flex-col">
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                    <div className="bg-rose-100 p-1.5 rounded-lg">
                        <NoSymbolIcon className="h-5 w-5 text-rose-600" />
                    </div>
                    <h3 className="text-lg font-black text-slate-800 tracking-tight">NIK Limit</h3>
                </div>
                <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-tighter">
                    {limitedNiks.length} Terdaftar
                </span>
            </div>
            <div className="flex-grow overflow-y-auto max-h-60 pr-2 custom-scrollbar">
                {limitedNiks.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-slate-400">
                        <NoSymbolIcon className="h-8 w-8 mb-2 opacity-20" />
                        <p className="text-xs font-medium">Belum ada NIK limit</p>
                    </div>
                ) : (
                    <ul className="space-y-2">
                        {limitedNiks.map((nik) => (
                            <li
                                key={nik.id}
                                className="flex items-center justify-between bg-rose-50/50 border border-rose-100 p-3 rounded-xl hover:bg-rose-50 transition-all group"
                            >
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-black text-rose-900 font-mono tracking-tight">{nik.number}</p>
                                    <p className="text-[10px] font-bold text-rose-600 truncate uppercase mt-0.5">{nik.name}</p>
                                </div>
                                <button
                                    onClick={() => onDelete(nik.id)}
                                    className="text-rose-300 hover:text-rose-600 p-1.5 rounded-lg hover:bg-white transition-all opacity-0 group-hover:opacity-100"
                                    title="Hapus dari daftar limit"
                                >
                                    <TrashIcon className="h-4 w-4" />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
};

export default LimitedPanel;
