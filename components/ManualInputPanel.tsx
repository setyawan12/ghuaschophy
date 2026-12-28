
import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, doc, writeBatch, Timestamp } from 'firebase/firestore';
import type { DataItem } from '../types';
import { PlusCircleIcon, TrashIcon, ClockIcon, DocumentDuplicateIcon, ExclamationTriangleIcon, XCircleIcon, SearchIcon } from './Icons';

interface ManualInputPanelProps {
    dbNiks: DataItem[];
    onSuccess: () => void;
}

const ManualInputPanel: React.FC<ManualInputPanelProps> = ({ dbNiks, onSuccess }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0); // State untuk navigasi keyboard
    const [draftList, setDraftList] = useState<DataItem[]>(() => {
        const saved = localStorage.getItem('nik_manual_drafts');
        try {
            return saved ? JSON.parse(saved) : [];
        } catch {
            return [];
        }
    });
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        localStorage.setItem('nik_manual_drafts', JSON.stringify(draftList));
    }, [draftList]);

    // Reset indeks highlight saat kata kunci pencarian berubah
    useEffect(() => {
        setSelectedIndex(0);
    }, [searchTerm]);

    const searchResults = dbNiks.filter(item => 
        (item.number.toLowerCase().includes(searchTerm.toLowerCase()) || 
         item.name.toLowerCase().includes(searchTerm.toLowerCase())) &&
        !draftList.some(d => d.number === item.number)
    ).slice(0, 5);

    const handleAddToDraft = (item: DataItem) => {
        if (!item) return;
        setDraftList(prev => [...prev, item]);
        setSearchTerm('');
    };

    const handleRemoveFromDraft = (number: string) => {
        setDraftList(prev => prev.filter(item => item.number !== number));
    };

    // Handler Navigasi Keyboard
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (searchResults.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < searchResults.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : prev));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            handleAddToDraft(searchResults[selectedIndex]);
        }
    };

    const triggerConfirm = (e: React.MouseEvent) => {
        e.preventDefault();
        if (draftList.length === 0) {
            alert("Tambahkan minimal satu orang ke antrian.");
            return;
        }
        if (!entryDate) {
            alert("Silakan pilih tanggal terlebih dahulu.");
            return;
        }
        setIsConfirmModalOpen(true);
    };

    const handleCommitEntries = async () => {
        setIsSaving(true);
        try {
            const batch = writeBatch(db);
            
            const dateParts = entryDate.split('-');
            const year = parseInt(dateParts[0], 10);
            const month = parseInt(dateParts[1], 10) - 1;
            const day = parseInt(dateParts[2], 10);
            
            const selectedDateObj = new Date(year, month, day, 12, 0, 0);
            const selectedTimestamp = Timestamp.fromDate(selectedDateObj);

            draftList.forEach(item => {
                const newEntryRef = doc(collection(db, "gas_entries"));
                batch.set(newEntryRef, {
                    number: item.number,
                    name: item.name,
                    type: item.type,
                    timestamp: selectedTimestamp
                });
            });

            await batch.commit();
            
            localStorage.removeItem('nik_manual_drafts');
            setDraftList([]);
            setIsConfirmModalOpen(false);
            onSuccess();
        } catch (error: any) {
            console.error("Firestore Commit Error:", error);
            alert(`Gagal menyimpan: ${error.message || 'Periksa koneksi atau izin database Anda.'}`);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="flex flex-col space-y-10">
            <div className="flex items-center gap-4">
                <div className="bg-slate-900 p-3 rounded-2xl shadow-xl">
                    <PlusCircleIcon className="h-7 w-7 text-emerald-400" />
                </div>
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Input Manual</h3>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">Specific Data Entry System</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Bagian Kiri: Pencarian & Tanggal */}
                <div className="lg:col-span-5 space-y-8">
                    <div className="bg-slate-50/50 p-6 rounded-3xl border border-slate-100 space-y-4">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">1. Pilih Tanggal Entri</label>
                        <div className="relative">
                            <input 
                                type="date"
                                value={entryDate}
                                onChange={(e) => setEntryDate(e.target.value)}
                                className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 outline-none shadow-sm font-bold text-slate-700 transition-all"
                            />
                        </div>
                        <p className="mt-1 text-[10px] text-slate-400 font-bold italic flex items-center gap-2">
                            <ClockIcon className="h-3 w-3" /> Data akan dicatat pada tanggal yang dipilih.
                        </p>
                    </div>

                    <div className="space-y-4">
                        <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">2. Cari & Tambah Orang</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                                <SearchIcon className="h-5 w-5 text-slate-400" />
                            </div>
                            <input
                                type="text"
                                placeholder="Ketik NIK atau Nama..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-full pl-14 pr-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 outline-none shadow-sm font-bold text-slate-700 transition-all"
                            />
                        </div>

                        {searchTerm.length > 0 && (
                            <div className="bg-white border-2 border-slate-50 rounded-3xl shadow-2xl overflow-hidden animate-fadeIn z-20 relative">
                                {searchResults.length > 0 ? (
                                    searchResults.map((item, index) => (
                                        <button
                                            key={item.number}
                                            type="button"
                                            onClick={() => handleAddToDraft(item)}
                                            onMouseEnter={() => setSelectedIndex(index)}
                                            className={`w-full flex items-center justify-between p-5 transition-all text-left border-b border-slate-50 last:border-0 ${index === selectedIndex ? 'bg-slate-900 text-white' : 'hover:bg-slate-50'}`}
                                        >
                                            <div>
                                                <p className={`text-sm font-black tracking-tight ${index === selectedIndex ? 'text-white' : 'text-slate-900'}`}>{item.name}</p>
                                                <p className={`text-[10px] font-black font-mono uppercase tracking-widest ${index === selectedIndex ? 'text-sky-400' : 'text-slate-400'}`}>{item.number}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {index === selectedIndex && (
                                                    <span className="text-[8px] font-black text-white/50 uppercase bg-white/10 px-2 py-1 rounded-lg">Enter ↵</span>
                                                )}
                                                <span className={`text-[10px] font-black px-4 py-2 rounded-xl uppercase tracking-widest ${index === selectedIndex ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/30' : 'bg-emerald-50 text-emerald-600'}`}>Tambah</span>
                                            </div>
                                        </button>
                                    ))
                                ) : (
                                    <div className="p-8 text-center text-slate-400 font-bold text-xs">Data tidak ditemukan.</div>
                                )}
                            </div>
                        )}
                        <p className="text-[10px] text-slate-400 font-bold italic ml-1">
                            * Gunakan panah ↑ ↓ dan Enter untuk navigasi cepat.
                        </p>
                    </div>
                </div>

                {/* Bagian Kanan: Daftar Antrian */}
                <div className="lg:col-span-7 flex flex-col bg-slate-50/50 border border-slate-100 rounded-[2.5rem] p-8 min-h-[500px]">
                    <div className="flex justify-between items-center mb-8">
                        <div className="flex items-center gap-3">
                            <h4 className="text-xs font-black text-slate-900 uppercase tracking-[0.2em]">Antrian Draft</h4>
                            <span className="bg-slate-900 text-white text-[10px] font-black px-3 py-1 rounded-full shadow-lg">{draftList.length}</span>
                        </div>
                        {draftList.length > 0 && (
                            <button 
                                type="button"
                                onClick={triggerConfirm}
                                className="bg-emerald-600 text-white text-[10px] font-black px-6 py-3 rounded-2xl hover:bg-emerald-700 shadow-xl shadow-emerald-200 transition-all flex items-center gap-2 uppercase tracking-widest"
                            >
                                Simpan Antrian
                            </button>
                        )}
                    </div>

                    <div className="flex-grow space-y-3 overflow-y-auto max-h-[450px] pr-2 custom-scrollbar">
                        {draftList.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-24 text-slate-300">
                                <div className="bg-white p-6 rounded-3xl shadow-sm mb-4">
                                    <DocumentDuplicateIcon className="h-12 w-12 opacity-20" />
                                </div>
                                <p className="text-xs font-bold text-center px-4 uppercase tracking-widest leading-loose">Antrian Kosong<br/><span className="text-[10px] opacity-60">Cari data di sebelah kiri</span></p>
                            </div>
                        ) : (
                            draftList.map(item => (
                                <div key={item.number} className="flex items-center justify-between bg-white border-2 border-slate-50 p-5 rounded-3xl shadow-sm group hover:border-sky-100 transition-all">
                                    <div className="min-w-0">
                                        <p className="text-sm font-black text-slate-900 truncate tracking-tight mb-1">{item.name}</p>
                                        <p className="text-[10px] font-black font-mono text-slate-400 truncate uppercase tracking-widest">{item.number}</p>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => handleRemoveFromDraft(item.number)}
                                        className="text-slate-200 hover:text-rose-500 p-2 rounded-xl hover:bg-rose-50 transition-all"
                                    >
                                        <TrashIcon className="h-6 w-6" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>

                    <div className="mt-6 pt-6 border-t border-slate-100 text-[10px] text-slate-400 font-bold italic text-center">
                        * Draft tersimpan sementara di browser hingga dikonfirmasi.
                    </div>
                </div>
            </div>

            {/* Custom Confirmation Modal */}
            {isConfirmModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md animate-fadeIn">
                    <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden transform transition-all animate-scaleIn border border-white/20">
                        <div className="p-10">
                            <div className="flex items-center justify-center w-20 h-20 mx-auto mb-6 bg-emerald-50 rounded-3xl">
                                <PlusCircleIcon className="w-10 h-10 text-emerald-600" />
                            </div>
                            <h3 className="text-2xl font-black text-center text-slate-900 mb-3 tracking-tight uppercase">
                                KONFIRMASI DATA
                            </h3>
                            <p className="text-sm text-center text-slate-500 mb-8 leading-relaxed font-medium">
                                Anda akan menyimpan <span className="font-black text-slate-900">{draftList.length} entri</span> untuk tanggal <span className="font-black text-sky-600">{entryDate}</span> ke database.
                            </p>

                            <div className="flex flex-col gap-4">
                                <button
                                    onClick={handleCommitEntries}
                                    disabled={isSaving}
                                    className="w-full py-5 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-emerald-200 flex items-center justify-center gap-3 uppercase tracking-widest text-xs disabled:opacity-50"
                                >
                                    {isSaving ? (
                                        <>
                                            <div className="w-5 h-5 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
                                            Memproses...
                                        </>
                                    ) : "Ya, Simpan Sekarang"}
                                </button>
                                <button
                                    onClick={() => setIsConfirmModalOpen(false)}
                                    disabled={isSaving}
                                    className="w-full py-5 px-6 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black rounded-2xl transition-all uppercase tracking-widest text-xs disabled:opacity-50"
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

export default ManualInputPanel;
