
import React, { useState, useEffect, useRef } from 'react';
import type { DataItem, HistoryItem } from '../types';
import { DataType } from '../types';
import { ClipboardDocumentCheckIcon, ForwardIcon, ExclamationTriangleIcon } from './Icons';

interface DisplayBoxProps {
    data: DataItem | null;
    onCopy: () => void;
    onSkip: () => void;
    onLimitPrevious?: () => void;
    lastCopiedItem?: HistoryItem | null;
    isLimitingPrevious?: boolean;
    target: number;
    progress: number;
    isLoading: boolean;
}

const DisplayBox: React.FC<DisplayBoxProps> = ({ data, onCopy, onSkip, onLimitPrevious, lastCopiedItem, isLimitingPrevious = false, target, progress, isLoading }) => {
    const [isConfirmingLimit, setIsConfirmingLimit] = useState(false);
    const limitButtonRef = useRef<HTMLButtonElement>(null);

    const isTargetReached = target > 0 && progress >= target;
    const progressPercentage = target > 0 ? (progress / target) * 100 : 0;

    useEffect(() => {
        setIsConfirmingLimit(false);
    }, [lastCopiedItem?.id, data?.number, isLimitingPrevious]);

    useEffect(() => {
        if (!isConfirmingLimit) return;

        const handleOutsidePress = (event: PointerEvent) => {
            if (limitButtonRef.current && !limitButtonRef.current.contains(event.target as Node)) {
                setIsConfirmingLimit(false);
            }
        };

        document.addEventListener('pointerdown', handleOutsidePress, { capture: true });
        return () => {
            document.removeEventListener('pointerdown', handleOutsidePress, { capture: true });
        };
    }, [isConfirmingLimit]);

    const handleLimitButtonClick = () => {
        if (!data || !lastCopiedItem || isLimitingPrevious || !onLimitPrevious) return;

        if (!isConfirmingLimit) {
            setIsConfirmingLimit(true);
            return;
        }

        setIsConfirmingLimit(false);
        onLimitPrevious();
    };

    const getDataTypePill = (type: DataType) => {
        const baseClasses = 'px-3 py-1 text-xs font-semibold rounded-full';
        if (type === DataType.Utama) {
            return <span className={`${baseClasses} bg-emerald-100 text-emerald-800`}>Data Utama</span>;
        }
        return <span className={`${baseClasses} bg-rose-100 text-rose-800`}>Data Cadangan</span>;
    };

    return (
        <div className="card p-6 lg:p-8 flex flex-col justify-between min-h-[400px] relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50 rounded-bl-full -mr-16 -mt-16 z-0"></div>
            
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                    <div>
                        <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Data Saat Ini</h2>
                        <div className="h-1 w-12 bg-sky-500 rounded-full"></div>
                    </div>
                    {data && getDataTypePill(data.type)}
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-sky-500"></div>
                    </div>
                ) : data ? (
                    <div className="space-y-6">
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Nomor Induk Kependudukan</p>
                            <p className="text-3xl lg:text-4xl font-black tracking-tighter text-slate-900 bg-slate-50 border border-slate-100 p-5 rounded-2xl shadow-inner font-mono">
                                {data.number}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Nama Lengkap</p>
                            <p className="text-2xl lg:text-3xl font-bold text-slate-800 leading-tight">{data.name}</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center justify-center h-40 text-center text-slate-500">
                        <p>Semua data telah digunakan. <br/> Periksa panel NIK Limit atau muat ulang.</p>
                    </div>
                )}
            </div>

            <div className="mt-6">
                <div className="mb-4">
                    <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-bold text-slate-700">Progres Target Mingguan</span>
                        <span className="text-sm font-black text-sky-600">{progress} / {target > 0 ? target : '∞'} NIK</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2.5">
                        <div className="bg-sky-500 h-2.5 rounded-full transition-all duration-300" style={{ width: `${Math.min(progressPercentage, 100)}%` }}></div>
                    </div>
                     {isTargetReached && <p className="text-center text-emerald-600 font-bold text-xs uppercase tracking-wider mt-2 bg-emerald-50 py-1 rounded-lg">Target Mingguan Tercapai!</p>}
                </div>

                <div className="space-y-3">
                    <button
                        onClick={onCopy}
                        disabled={!data || isTargetReached || isLimitingPrevious}
                        className="w-full flex items-center justify-center gap-3 bg-sky-600 text-white font-black py-4 px-6 rounded-2xl shadow-lg shadow-sky-200 hover:bg-sky-700 hover:shadow-sky-300 transition-all active:scale-95 disabled:bg-slate-300 disabled:shadow-none disabled:cursor-not-allowed group"
                    >
                        <ClipboardDocumentCheckIcon className="h-6 w-6 group-hover:scale-110 transition-transform" />
                        <span className="uppercase tracking-wider">Salin & Lanjut</span>
                    </button>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                            onClick={onSkip}
                            disabled={!data || isLimitingPrevious}
                            className="w-full flex items-center justify-center gap-2 bg-slate-100 text-slate-600 font-bold py-3.5 px-5 rounded-2xl border border-slate-200 hover:bg-slate-200 hover:text-slate-800 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <ForwardIcon className="h-5 w-5" />
                            <span className="uppercase tracking-widest text-xs">Lewati</span>
                        </button>
                        <button
                            ref={limitButtonRef}
                            onClick={handleLimitButtonClick}
                            disabled={!data || !lastCopiedItem || isLimitingPrevious}
                            title={lastCopiedItem ? `Limitkan ${lastCopiedItem.name} (${lastCopiedItem.number}) dan langsung salin data saat ini` : 'Belum ada NIK yang diinput hari ini'}
                            className={`w-full flex flex-col items-center justify-center font-bold py-2.5 px-4 rounded-2xl border transition-all active:scale-95 disabled:bg-slate-50 disabled:border-slate-200 disabled:text-slate-400 disabled:opacity-60 disabled:cursor-not-allowed ${
                                isConfirmingLimit
                                    ? 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700 shadow-lg shadow-rose-200 ring-2 ring-rose-300'
                                    : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 hover:border-rose-300 hover:text-rose-800'
                            }`}
                        >
                            {isConfirmingLimit && lastCopiedItem && data ? (
                                <>
                                    <span className="flex items-center gap-1.5 uppercase tracking-widest text-xs font-black">
                                        <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
                                        Anda yakin?
                                    </span>
                                    <span className="text-[10px] font-medium text-rose-100 leading-tight mt-0.5 w-full text-center truncate">
                                        Limit: {lastCopiedItem.name}
                                    </span>
                                    <span className="text-[10px] font-medium text-rose-100/90 leading-tight w-full text-center truncate">
                                        Ganti: {data.name}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <span className="flex items-center gap-1.5 uppercase tracking-widest text-xs font-black">
                                        <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
                                        {isLimitingPrevious ? 'Memproses...' : 'Limit Sebelumnya'}
                                    </span>
                                    {lastCopiedItem && (
                                        <span className="text-[10px] font-semibold text-rose-600 truncate max-w-full mt-0.5">
                                            {lastCopiedItem.name}
                                        </span>
                                    )}
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DisplayBox;
