import React from 'react';
import { DocumentDuplicateIcon } from './Icons';

const Header: React.FC = () => {
    return (
        <header className="bg-white border-b border-slate-200">
            <div className="container mx-auto px-4 lg:px-8 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="bg-sky-600 p-2 rounded-xl shadow-lg shadow-sky-200">
                        <DocumentDuplicateIcon className="h-6 w-6 text-white"/>
                    </div>
                    <div>
                        <h1 className="text-xl lg:text-2xl font-black text-slate-900 tracking-tight">
                            NIK ASSISTANT
                        </h1>
                        <p className="text-[10px] font-bold text-sky-600 tracking-[0.2em] uppercase opacity-80">Data Entry Optimization</p>
                    </div>
                </div>
                <div className="hidden sm:flex items-center gap-4">
                    <div className="flex flex-col items-end">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Status</span>
                        <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600">
                            <span className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></span>
                            Sistem Aktif
                        </span>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
