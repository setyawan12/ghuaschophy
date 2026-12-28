
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../firebase';
import { collection, getDocs, query, where, orderBy, Timestamp } from 'firebase/firestore';
import type { EntryLog } from '../types';
import { ChartBarIcon, MinusCircleIcon, ForwardIcon, ExclamationTriangleIcon, TrashIcon, DocumentDuplicateIcon, SearchIcon } from './Icons';

interface TrackerPanelProps {
    onDecrement: (number: string) => Promise<void> | void;
    onResetEntries: (start: Date, end: Date) => void;
    onResetLimited: (start: Date, end: Date) => void;
}

const TrackerPanel: React.FC<TrackerPanelProps> = ({ onDecrement, onResetEntries, onResetLimited }) => {
    const [entries, setEntries] = useState<EntryLog[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    
    // State for Custom Modal
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);
    const [pendingResetType, setPendingResetType] = useState<'entries' | 'limited' | null>(null);

    // Filters
    const [filterYear, setFilterYear] = useState(new Date().getFullYear());
    const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
    const [filterDay, setFilterDay] = useState<number | 'all'>('all');

    const getDateRange = useCallback(() => {
        const start = new Date(filterYear, filterMonth - 1, filterDay === 'all' ? 1 : filterDay);
        const end = new Date(filterYear, filterMonth - 1, filterDay === 'all' ? new Date(filterYear, filterMonth, 0).getDate() : filterDay, 23, 59, 59, 999);
        return { start, end };
    }, [filterYear, filterMonth, filterDay]);

    const fetchEntries = useCallback(async () => {
        setIsLoading(true);
        try {
            const { start, end } = getDateRange();

            const q = query(
                collection(db, "gas_entries"),
                where("timestamp", ">=", Timestamp.fromDate(start)),
                where("timestamp", "<=", Timestamp.fromDate(end)),
                orderBy("timestamp", "desc")
            );
            
            const snapshot = await getDocs(q);
            const fetched = snapshot.docs.map(doc => doc.data() as EntryLog);
            setEntries(fetched);
        } catch (error) {
            console.error("Error fetching filtered entries:", error);
        } finally {
            setIsLoading(false);
        }
    }, [getDateRange]);

    useEffect(() => {
        fetchEntries();
    }, [fetchEntries]);

    // Grouping for counts
    const filteredEntries = entries.filter(e => 
        e.number.toLowerCase().includes(searchTerm.toLowerCase()) || 
        e.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const counts: { [key: string]: { number: string; name: string; count: number } } = {};
    filteredEntries.forEach(entry => {
        if (!counts[entry.number]) {
            counts[entry.number] = { number: entry.number, name: entry.name, count: 0 };
        }
        counts[entry.number].count++;
    });
    const entryCounts = Object.values(counts).sort((a, b) => b.count - a.count);

    // Totals for stats
    const totalEntriesCount = filteredEntries.length;
    const uniqueNiksCount = entryCounts.length;

    const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i);
    const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni", 
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const daysInMonth = new Date(filterYear, filterMonth, 0).getDate();

    const triggerResetConfirm = (type: 'entries' | 'limited') => {
        setPendingResetType(type);
        setIsResetModalOpen(true);
    };

    const handleExecuteReset = () => {
        if (!pendingResetType) return;
        const { start, end } = getDateRange();
        
        if (pendingResetType === 'entries') onResetEntries(start, end);
        else onResetLimited(start, end);
        
        setIsResetModalOpen(false);
        setPendingResetType(null);
        setTimeout(fetchEntries, 1000);
    };

    const handleDecrementClick = async (number: string) => {
        setIsActionLoading(true);
        try {
            await onDecrement(number);
            // Refresh data agar UI terupdate dan kartu yang count-nya jadi 0 langsung hilang
            await fetchEntries();
        } finally {
            setIsActionLoading(false);
        }
    };

    const getPeriodText = () => {
        return filterDay === 'all' 
            ? `${months[filterMonth - 1]} ${filterYear}`
            : `${filterDay} ${months[filterMonth - 1]} ${filterYear}`;
    };

    return (
        <div className="flex flex-col space-y-10">
            <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                        <div className="bg-slate-900 p-3 rounded-2xl shadow-xl">
                            <ChartBarIcon className="h-7 w-7 text-sky-400" />
                        </div>
                        <div>
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">PELACAK & REKAP</h3>
                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">Real-time Usage Monitoring</p>
                        </div>
                    </div>
                    <div className="relative w-full sm:w-80">
                        <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                            <SearchIcon className="h-5 w-5 text-slate-400" />
                        </div>
                        <input
                            type="text"
                            placeholder="Cari NIK atau Nama..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 focus:outline-none font-bold text-slate-700 shadow-sm transition-all"
                        />
                    </div>
                </div>

                {/* Summary Stats & Filter Controls */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Stats Cards */}
                    <div className="lg:col-span-4 grid grid-cols-2 gap-4">
                        <div className="bg-slate-900 rounded-3xl p-6 shadow-2xl flex flex-col justify-center relative overflow-hidden group">
                            <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/10 rounded-full -mr-12 -mt-12 blur-2xl group-hover:bg-sky-500/20 transition-all"></div>
                            <span className="text-[10px] font-black text-sky-400 uppercase tracking-[0.2em] mb-2 relative z-10">Total Entri</span>
                            <span className="text-4xl font-black text-white relative z-10">{isLoading ? '...' : totalEntriesCount}</span>
                        </div>
                        <div className="bg-white border-2 border-slate-100 rounded-3xl p-6 shadow-sm flex flex-col justify-center hover:border-sky-100 transition-all">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">NIK Terpakai</span>
                            <span className="text-4xl font-black text-slate-800">{isLoading ? '...' : uniqueNiksCount}</span>
                        </div>
                    </div>

                    {/* Filter Controls */}
                    <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
                        <div className="space-y-2">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tahun</label>
                            <select 
                                value={filterYear}
                                onChange={(e) => setFilterYear(Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-black text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                            >
                                {years.map(y => <option key={y} value={y}>{y}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Bulan</label>
                            <select 
                                value={filterMonth}
                                onChange={(e) => setFilterMonth(Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-black text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                            >
                                {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Hari</label>
                            <select 
                                value={filterDay}
                                onChange={(e) => setFilterDay(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-black text-slate-700 focus:ring-2 focus:ring-sky-500 outline-none transition-all shadow-sm appearance-none cursor-pointer"
                            >
                                <option value="all">Semua Hari</option>
                                {Array.from({ length: daysInMonth }, (_, i) => (
                                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                {/* Content Area */}
                <div className="min-h-[300px] relative">
                    {isActionLoading && (
                        <div className="absolute inset-0 bg-white/60 z-10 flex items-center justify-center rounded-3xl backdrop-blur-sm">
                             <div className="animate-spin rounded-full h-10 w-10 border-t-4 border-b-4 border-slate-900"></div>
                        </div>
                    )}
                    
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-24 space-y-4">
                            <div className="animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 border-sky-500"></div>
                            <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Sinkronisasi Data...</p>
                        </div>
                    ) : entryCounts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-24 bg-slate-50 rounded-[2.5rem] border-2 border-dashed border-slate-200">
                            <div className="bg-white p-6 rounded-3xl shadow-sm mb-4">
                                <DocumentDuplicateIcon className="h-12 w-12 text-slate-200" />
                            </div>
                            <p className="text-slate-400 font-bold text-sm">Tidak ada entri untuk periode ini.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                            {entryCounts.map((entry) => (
                                <div
                                    key={entry.number}
                                    className="flex items-center justify-between bg-white border-2 border-slate-50 p-5 rounded-3xl shadow-sm hover:shadow-xl hover:border-sky-100 transition-all group relative overflow-hidden"
                                >
                                    <div className="flex-1 min-w-0 relative z-10">
                                        <p className="text-sm font-black font-mono text-slate-900 truncate tracking-tight mb-1">{entry.number}</p>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">{entry.name}</p>
                                    </div>
                                    <div className="flex items-center gap-4 ml-4 relative z-10">
                                        <button
                                            onClick={() => handleDecrementClick(entry.number)}
                                            disabled={isActionLoading}
                                            className="text-slate-200 hover:text-rose-500 p-2 rounded-xl hover:bg-rose-50 transition-all sm:opacity-0 group-hover:opacity-100 disabled:opacity-30"
                                            title="Kurangi 1 entri"
                                        >
                                            <MinusCircleIcon className="h-6 w-6" />
                                        </button>
                                        <div className="flex flex-col items-center bg-slate-900 rounded-2xl px-4 py-2 shadow-lg min-w-[60px]">
                                            <span className="text-[8px] text-sky-400 font-black uppercase tracking-tighter mb-0.5">Usage</span>
                                            <span className="font-black text-2xl text-white leading-none">{entry.count}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Rules & Policy Section */}
            <div className="border-t-2 border-slate-100 pt-10">
                <div className="flex items-center gap-3 mb-6">
                    <div className="bg-amber-100 p-2 rounded-xl">
                        <ExclamationTriangleIcon className="h-5 w-5 text-amber-600" />
                    </div>
                    <h4 className="text-xl font-black text-slate-900 tracking-tight uppercase">Kebijakan Sistem</h4>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <div className="bg-slate-50/80 border border-slate-100 p-8 rounded-[2rem] space-y-6">
                        <div className="space-y-3">
                            <p className="font-black text-xs text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                <span className="h-1.5 w-1.5 bg-sky-500 rounded-full"></span>
                                Reset Otomatis Bulanan
                            </p>
                            <p className="text-slate-500 text-sm leading-relaxed font-medium">
                                Sistem melakukan <span className="text-slate-900 font-bold">filtering data bulanan</span> secara otomatis. Data Utama dan Cadangan akan kembali tersedia di setiap tanggal 1, kecuali NIK tersebut masih tercatat dalam daftar Limit.
                            </p>
                        </div>
                        <div className="space-y-3">
                            <p className="font-black text-xs text-slate-800 uppercase tracking-widest flex items-center gap-2">
                                <span className="h-1.5 w-1.5 bg-sky-500 rounded-full"></span>
                                Pengelolaan NIK Limit
                            </p>
                            <p className="text-slate-500 text-sm leading-relaxed font-medium">
                                NIK yang ditandai gagal akan masuk ke daftar <span className="text-slate-900 font-bold">Limit</span> dan tidak akan muncul di Menu Input hingga dihapus secara manual atau bulan berganti.
                            </p>
                        </div>
                    </div>

                    <div className="bg-rose-50/50 border border-rose-100 p-8 rounded-[2rem] space-y-6">
                        <p className="font-black text-rose-800 flex items-center gap-2 uppercase tracking-[0.2em] text-[10px]">
                            Danger Zone (Administrator Only)
                        </p>
                        <div className="flex flex-col gap-4">
                            <button 
                                onClick={() => triggerResetConfirm('limited')}
                                className="w-full bg-white border-2 border-rose-100 text-rose-600 text-xs font-black py-4 px-6 rounded-2xl hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all shadow-sm uppercase tracking-widest"
                            >
                                Reset NIK Limit Periode Ini
                            </button>
                            <button 
                                onClick={() => triggerResetConfirm('entries')}
                                className="w-full bg-white border-2 border-rose-100 text-rose-600 text-xs font-black py-4 px-6 rounded-2xl hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-all shadow-sm uppercase tracking-widest"
                            >
                                Reset Semua Entri Periode Ini
                            </button>
                        </div>
                        <p className="text-[10px] text-rose-400 font-bold italic text-center">
                            * Tindakan ini akan menghapus data permanen di database.
                        </p>
                    </div>
                </div>
            </div>

            {/* Custom Reset Confirmation Modal */}
            {isResetModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
                    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-scaleIn border border-white/20">
                        <div className="p-10">
                            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-rose-50 rounded-3xl">
                                <ExclamationTriangleIcon className="w-10 h-10 text-rose-600" />
                            </div>
                            <h3 className="text-2xl font-black text-center text-slate-900 mb-3 tracking-tight">
                                KONFIRMASI RESET
                            </h3>
                            <p className="text-sm text-center text-slate-500 mb-8 leading-relaxed font-medium">
                                Apakah Anda yakin ingin menghapus 
                                <span className="font-black text-rose-600"> {pendingResetType === 'entries' ? 'SEMUA ENTRI' : 'SEMUA DAFTAR NIK LIMIT'}</span> 
                                untuk periode <span className="font-black text-slate-900">{getPeriodText()}</span>? 
                                <br/><span className="text-[10px] text-rose-400 font-black uppercase tracking-widest mt-4 inline-block">Tindakan ini permanen</span>
                            </p>

                            <div className="flex flex-col gap-4">
                                <button
                                    onClick={handleExecuteReset}
                                    className="w-full py-5 px-6 bg-rose-600 hover:bg-rose-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-rose-200 flex items-center justify-center gap-3 uppercase tracking-widest text-xs"
                                >
                                    <TrashIcon className="h-5 w-5" />
                                    Ya, Hapus Sekarang
                                </button>
                                <button
                                    onClick={() => {
                                        setIsResetModalOpen(false);
                                        setPendingResetType(null);
                                    }}
                                    className="w-full py-5 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black rounded-2xl transition-all uppercase tracking-widest text-xs"
                                >
                                    Batalkan
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default TrackerPanel;
