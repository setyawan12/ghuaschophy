import React from 'react';
import { CogIcon, InfoIcon, ClockIcon } from './Icons';

interface SettingsPanelProps {
    resetDayIndex: number;
    onChangeResetDayIndex: (dayIndex: number) => void;
    onRefreshPool: () => void;
    currentWeekRange: { startOfWeek: Date; endOfWeek: Date };
}

const DAYS_OF_WEEK = [
    { index: 1, label: 'Senin', desc: 'Siklus baru dimulai setiap hari Senin 00:00' },
    { index: 2, label: 'Selasa', desc: 'Siklus baru dimulai setiap hari Selasa 00:00' },
    { index: 3, label: 'Rabu', desc: 'Siklus baru dimulai setiap hari Rabu 00:00' },
    { index: 4, label: 'Kamis', desc: 'Siklus baru dimulai setiap hari Kamis 00:00' },
    { index: 5, label: 'Jumat', desc: 'Siklus baru dimulai melepaskan pasokan hari Jumat 00:00' },
    { index: 6, label: 'Sabtu', desc: 'Siklus baru dimulai setiap hari Sabtu 00:00' },
    { index: 0, label: 'Minggu', desc: 'Siklus baru dimulai setiap hari Minggu 00:00' },
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
    resetDayIndex,
    onChangeResetDayIndex,
    onRefreshPool,
    currentWeekRange,
}) => {
    const formatDateShort = (date: Date) => {
        return date.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const currentDayObj = DAYS_OF_WEEK.find(d => d.index === resetDayIndex) || DAYS_OF_WEEK[0];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                    <div className="bg-sky-100 p-2.5 rounded-2xl text-sky-600">
                        <CogIcon className="h-6 w-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-black text-slate-900 tracking-tight">Pengaturan Reset Mingguan</h2>
                        <p className="text-xs text-slate-500 font-bold">Atur hari penurunan gas & siklus reset data NIK</p>
                    </div>
                </div>
            </div>

            {/* Banner Periode Aktif */}
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className="bg-sky-600 text-white p-2 rounded-xl mt-0.5">
                        <ClockIcon className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <span className="text-[10px] font-black uppercase tracking-wider text-sky-600">Periode Input Mingguan Saat Ini</span>
                        <h3 className="text-base font-black text-slate-800">
                            {formatDateShort(currentWeekRange.startOfWeek)} — {formatDateShort(currentWeekRange.endOfWeek)}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                            Siklus data di-reset otomatis setiap hari <strong className="text-sky-700 font-bold">{currentDayObj.label}</strong>.
                        </p>
                    </div>
                </div>

                <button
                    onClick={onRefreshPool}
                    type="button"
                    className="w-full md:w-auto px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm active:scale-95 whitespace-nowrap"
                >
                    Segarkan Siklus Minggu Ini
                </button>
            </div>

            {/* Form Pilihan Hari Reset */}
            <div className="space-y-4">
                <h3 className="text-sm font-black uppercase tracking-wider text-slate-700">Pilih Hari Reset Pasokan Gas:</h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {DAYS_OF_WEEK.map((day) => {
                        const isSelected = resetDayIndex === day.index;
                        return (
                            <button
                                key={day.index}
                                type="button"
                                onClick={() => onChangeResetDayIndex(day.index)}
                                className={`flex flex-col text-left p-4 rounded-2xl border transition-all ${
                                    isSelected
                                        ? 'bg-sky-600 border-sky-600 text-white shadow-md ring-2 ring-sky-300'
                                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                                }`}
                            >
                                <div className="flex items-center justify-between w-full">
                                    <span className="font-black text-base">{day.label}</span>
                                    {isSelected && (
                                        <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider text-white">
                                            Aktif
                                        </span>
                                    )}
                                </div>
                                <span className={`text-xs mt-1 font-medium ${isSelected ? 'text-sky-100' : 'text-slate-500'}`}>
                                    {day.desc}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Kartu Informasi Aturan */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-slate-800">
                    <InfoIcon className="h-5 w-5 text-sky-600" />
                    <h4 className="text-xs font-black uppercase tracking-wider">Aturan Siklus & Pembatasan NIK:</h4>
                </div>
                <ul className="list-disc list-inside space-y-2 text-xs text-slate-600 font-medium leading-relaxed pl-1">
                    <li>
                        <strong>Pasokan Mingguan (1 Minggu):</strong> NIK yang diinput dalam kurun waktu 1 minggu akan disimpan. Pada hari reset (misalnya hari <strong className="text-slate-800">{currentDayObj.label}</strong>), NIK yang tidak kena limit akan kembali dapat digunakan untuk siklus minggu berikutnya.
                    </li>
                    <li>
                        <strong>NIK Limit (1 Bulan Tetap):</strong> NIK yang masuk dalam daftar Limit akan tetap dikunci selama <strong>1 bulan penuh</strong> dan tidak akan pernah terpengaruh oleh reset mingguan.
                    </li>
                    <li>
                        <strong>Rotasi Otomatis:</strong> Jika data NIK utama minggu ini sudah habis digunakan, sistem akan beralih ke data cadangan secara otomatis.
                    </li>
                </ul>
            </div>
        </div>
    );
};

export default SettingsPanel;
