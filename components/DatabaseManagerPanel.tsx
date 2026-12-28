import React, { useState } from 'react';
import { DataType } from '../types';
import type { DataItem } from '../types';
import { PlusCircleIcon, TrashIcon, SearchIcon, ServerIcon, ExclamationTriangleIcon } from './Icons';

interface DbNikItem extends DataItem {
    id?: string;
}

interface DatabaseManagerPanelProps {
    dbNiks: DbNikItem[];
    onAddNik: (nik: Omit<DbNikItem, 'id'>) => Promise<boolean>;
    onDeleteNik: (id: string) => Promise<boolean>;
}

const DatabaseManagerPanel: React.FC<DatabaseManagerPanelProps> = ({ dbNiks, onAddNik, onDeleteNik }) => {
    const [nikInput, setNikInput] = useState('');
    const [nameInput, setNameInput] = useState('');
    const [typeInput, setTypeInput] = useState<DataType>(DataType.Utama);
    
    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | DataType>('all');
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const cleanNik = nikInput.trim();
        const cleanName = nameInput.trim();

        if (!/^\d{16}$/.test(cleanNik)) {
            alert('NIK harus terdiri dari 16 angka saja.');
            return;
        }

        if (!cleanName) {
            alert('Nama tidak boleh kosong.');
            return;
        }

        // Check duplicates
        const exists = dbNiks.some(item => item.number === cleanNik);
        if (exists) {
            alert('NIK ini sudah terdaftar di database.');
            return;
        }

        setIsSubmitting(true);
        const success = await onAddNik({
            number: cleanNik,
            name: cleanName,
            type: typeInput
        });

        setIsSubmitting(false);
        if (success) {
            setNikInput('');
            setNameInput('');
        }
    };

    const handleDeleteClick = (id: string) => {
        setDeleteConfirmId(id);
    };

    const confirmDelete = async (id: string) => {
        setIsSubmitting(true);
        await onDeleteNik(id);
        setIsSubmitting(false);
        setDeleteConfirmId(null);
    };

    const cancelDelete = () => {
        setDeleteConfirmId(null);
    };

    // Filtered results
    const filteredNiks = dbNiks.filter(item => {
        const matchesSearch = item.number.includes(searchTerm) || 
            item.name.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesType = typeFilter === 'all' || item.type === typeFilter;
        
        return matchesSearch && matchesType;
    });

    return (
        <div className="flex flex-col space-y-10">
            <div className="flex items-center gap-4">
                <div className="bg-slate-900 p-3 rounded-2xl shadow-xl">
                    <ServerIcon className="h-7 w-7 text-sky-400" />
                </div>
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Kelola Database NIK</h3>
                    <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] mt-1">Database Master Management</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                {/* Form Tambah NIK Baru (Kiri) */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="card p-6 border border-slate-100 bg-white shadow-md rounded-3xl">
                        <h4 className="text-lg font-black text-slate-800 tracking-tight mb-5 uppercase">Tambah NIK Baru</h4>
                        <form onSubmit={handleAdd} className="space-y-5">
                            <div className="space-y-2">
                                <label htmlFor="new-nik" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                    Nomor NIK (16 Angka)
                                </label>
                                <input
                                    id="new-nik"
                                    type="text"
                                    maxLength={16}
                                    value={nikInput}
                                    onChange={(e) => setNikInput(e.target.value.replace(/\D/g, ''))}
                                    placeholder="Contoh: 331002..."
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-mono font-bold text-slate-700 transition-all"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <label htmlFor="new-name" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                                    Nama Lengkap
                                </label>
                                <input
                                    id="new-name"
                                    type="text"
                                    value={nameInput}
                                    onChange={(e) => setNameInput(e.target.value)}
                                    placeholder="Nama (Wilayah)"
                                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 focus:bg-white outline-none font-bold text-slate-700 transition-all"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-2">
                                    Tipe Barisan
                                </span>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setTypeInput(DataType.Utama)}
                                        className={`py-3 rounded-2xl font-bold text-sm border transition-all ${
                                            typeInput === DataType.Utama
                                                ? 'bg-sky-50 border-sky-300 text-sky-700 shadow-sm ring-1 ring-sky-200'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        Utama
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTypeInput(DataType.Cadangan)}
                                        className={`py-3 rounded-2xl font-bold text-sm border transition-all ${
                                            typeInput === DataType.Cadangan
                                                ? 'bg-indigo-50 border-indigo-300 text-indigo-700 shadow-sm ring-1 ring-indigo-200'
                                                : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                        }`}
                                    >
                                        Cadangan
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full mt-2 bg-slate-900 hover:bg-black text-white py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-lg active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                <PlusCircleIcon className="h-5 w-5" />
                                {isSubmitting ? 'Menyimpan...' : 'Tambah ke Database'}
                            </button>
                        </form>
                    </div>
                </div>

                {/* List & Search NIK (Kanan) */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="card p-6 border border-slate-100 bg-white shadow-md rounded-3xl flex flex-col h-full min-h-[480px]">
                        <div className="flex flex-col sm:flex-row gap-4 items-center justify-between mb-6">
                            <h4 className="text-lg font-black text-slate-800 tracking-tight uppercase">Daftar NIK Master ({filteredNiks.length})</h4>
                            
                            {/* Type filters */}
                            <div className="flex bg-slate-100 p-1 rounded-2xl border border-slate-200/50 self-start sm:self-auto">
                                <button
                                    onClick={() => setTypeFilter('all')}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                        typeFilter === 'all'
                                            ? 'bg-white text-slate-800 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Semua
                                </button>
                                <button
                                    onClick={() => setTypeFilter(DataType.Utama)}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                        typeFilter === DataType.Utama
                                            ? 'bg-white text-sky-600 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Utama
                                </button>
                                <button
                                    onClick={() => setTypeFilter(DataType.Cadangan)}
                                    className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                        typeFilter === DataType.Cadangan
                                            ? 'bg-white text-indigo-600 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Cadangan
                                </button>
                            </div>
                        </div>

                        {/* Search Input */}
                        <div className="relative mb-6">
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Cari berdasarkan NIK atau Nama..."
                                className="w-full pl-12 pr-5 py-3 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 outline-none transition-all font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-medium"
                            />
                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                                <SearchIcon className="h-5 w-5" />
                            </div>
                        </div>

                        {/* Results list */}
                        <div className="flex-grow overflow-y-auto max-h-[380px] pr-2 scrollbar-thin">
                            {filteredNiks.length === 0 ? (
                                <div className="text-center py-12 text-slate-400 font-bold flex flex-col items-center justify-center gap-3">
                                    <ExclamationTriangleIcon className="h-10 w-10 text-slate-300" />
                                    <span>Tidak ada NIK yang cocok ditemukan.</span>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {filteredNiks.map((item) => (
                                        <div
                                            key={item.id || item.number}
                                            className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-slate-50 hover:bg-slate-100/75 border border-slate-200/50 rounded-2xl transition-all gap-4"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-10 w-10 rounded-xl bg-slate-200 flex items-center justify-center font-black text-slate-600 text-sm">
                                                    {item.name.substring(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-800">{item.name}</div>
                                                    <div className="font-mono text-xs text-slate-400 mt-0.5">{item.number}</div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 self-end sm:self-auto">
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                                    item.type === DataType.Utama
                                                        ? 'bg-sky-100 text-sky-700'
                                                        : 'bg-indigo-100 text-indigo-700'
                                                }`}>
                                                    {item.type}
                                                </span>

                                                {deleteConfirmId === item.id ? (
                                                    <div className="flex items-center gap-1.5 bg-rose-50 p-1.5 rounded-xl border border-rose-200 animate-fadeIn">
                                                        <span className="text-[10px] font-black text-rose-700 uppercase tracking-wide px-1">Yakin?</span>
                                                        <button
                                                            onClick={() => confirmDelete(item.id!)}
                                                            className="bg-rose-600 hover:bg-rose-700 text-white font-black text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all"
                                                        >
                                                            Ya
                                                        </button>
                                                        <button
                                                            onClick={cancelDelete}
                                                            className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-[10px] uppercase tracking-wider px-2.5 py-1.5 rounded-lg transition-all"
                                                        >
                                                            Batal
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleDeleteClick(item.id!)}
                                                        disabled={!item.id}
                                                        title={!item.id ? "Tidak dapat menghapus item bawaan tanpa ID database" : "Hapus NIK dari database"}
                                                        className="text-slate-400 hover:text-rose-600 p-2 hover:bg-rose-50 rounded-xl transition-all disabled:opacity-30"
                                                    >
                                                        <TrashIcon className="h-5 w-5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default DatabaseManagerPanel;
