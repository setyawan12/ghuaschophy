
import { PRIMARY_DATA, RESERVE_DATA } from '../constants';
import { DataType } from '../types';
import type { HistoryItem, LimitedNik, DataItem } from '../types';

export interface AIAnalysisResult {
    type: 'summary' | 'missed_primary' | 'reserve_usage' | 'limited' | 'general';
    content: string;
    data?: any[];
}

export const analyzeData = (
    history: HistoryItem[],
    limitedNiks: LimitedNik[],
    targetDate: Date,
    dbNiks?: DataItem[]
): AIAnalysisResult[] => {
    const results: AIAnalysisResult[] = [];
    const dateStr = targetDate.toDateString();
    
    // Filter history for the specific date
    const dailyHistory = history.filter(h => h.timestamp.toDate().toDateString() === dateStr);
    const dailyNikSet = new Set(dailyHistory.map(h => h.number));
    
    // All limited NIKs (usually monthly, but we can check if they are in the current pool)
    const limitedNikSet = new Set(limitedNiks.map(l => l.number));

    // Get active NIK pool (fall back to static constants if not available)
    const activeNiks = dbNiks || [...PRIMARY_DATA, ...RESERVE_DATA];
    const primaryDataPool = activeNiks.filter(item => item.type === DataType.Utama);

    // 1. Missed Primary Data (Primary data that is NOT in history AND NOT in limited)
    const missedPrimary = primaryDataPool.filter(p => !dailyNikSet.has(p.number) && !limitedNikSet.has(p.number));
    if (missedPrimary.length > 0) {
        results.push({
            type: 'missed_primary',
            content: `Ditemukan ${missedPrimary.length} data utama yang belum diinput hari ini (tidak termasuk yang sudah limit).`,
            data: missedPrimary
        });
    }

    // 2. Reserve Usage
    const reserveUsed = dailyHistory.filter(h => h.type === DataType.Cadangan);
    if (reserveUsed.length > 0) {
        results.push({
            type: 'reserve_usage',
            content: `Hari ini menggunakan ${reserveUsed.length} data cadangan.`,
            data: reserveUsed
        });
    }

    // 3. Limited Data
    const dailyLimited = limitedNiks.filter(l => l.timestamp.toDate().toDateString() === dateStr);
    if (dailyLimited.length > 0) {
        results.push({
            type: 'limited',
            content: `Ada ${dailyLimited.length} NIK yang ditandai limit hari ini.`,
            data: dailyLimited
        });
    }

    // 4. Summary
    results.push({
        type: 'summary',
        content: `Ringkasan: Total input hari ini adalah ${dailyHistory.length}. Data Utama: ${dailyHistory.filter(h => h.type === DataType.Utama).length}, Data Cadangan: ${reserveUsed.length}.`
    });

    return results;
};

export const answerQuestion = (
    question: string,
    history: HistoryItem[],
    limitedNiks: LimitedNik[],
    selectedDate: Date,
    dbNiks?: DataItem[]
): string => {
    const q = question.toLowerCase();
    const dateStr = selectedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    
    const dailyHistory = history.filter(h => h.timestamp.toDate().toDateString() === selectedDate.toDateString());
    const dailyNikSet = new Set(dailyHistory.map(h => h.number));
    const limitedNikSet = new Set(limitedNiks.map(l => l.number));

    const activeNiks = dbNiks || [...PRIMARY_DATA, ...RESERVE_DATA];
    const primaryDataPool = activeNiks.filter(item => item.type === DataType.Utama);
    const reserveDataPool = activeNiks.filter(item => item.type === DataType.Cadangan);

    // Helper to find names in query
    const findMentionedData = (dataPool: DataItem[]) => {
        return dataPool.filter(item => q.includes(item.name.toLowerCase()) || q.includes(item.number));
    };

    // Check for specific NIK or Name mentioned
    const mentionedInPrimary = findMentionedData(primaryDataPool);
    const mentionedInReserve = findMentionedData(reserveDataPool);
    const allMentioned = [...mentionedInPrimary, ...mentionedInReserve];

    if (allMentioned.length > 0) {
        const item = allMentioned[0];
        const isInputted = dailyNikSet.has(item.number);
        const isLimited = limitedNikSet.has(item.number);
        
        let response = `Mengenai **${item.name}** (${item.number}):\n`;
        if (isInputted) {
            response += `✅ Sudah diinput pada tanggal ${dateStr}.`;
        } else if (isLimited) {
            response += `⚠️ Sedang dalam daftar **LIMIT** untuk bulan ini.`;
        } else {
            response += `❌ Belum diinput pada tanggal ${dateStr}.`;
        }
        return response;
    }

    // Missed Primary Data
    if (/\b(ketinggalan|lewat|belum|missed|sisa|kurang|lupa|skip)\b/.test(q) && /\b(utama|primary|penting)\b/.test(q)) {
        const missed = primaryDataPool.filter(p => !dailyNikSet.has(p.number) && !limitedNikSet.has(p.number));
        if (missed.length === 0) return `Bagus! Semua data utama untuk tanggal ${dateStr} sudah diinput atau memang sedang limit.`;
        
        let response = `Ada **${missed.length}** data utama yang belum diinput pada ${dateStr}:\n\n`;
        response += missed.slice(0, 15).map((m, i) => `${i + 1}. **${m.name}**`).join('\n');
        if (missed.length > 15) response += `\n\n...dan ${missed.length - 15} lainnya.`;
        return response;
    }

    // Reserve Data
    if (/\b(cadangan|reserve|tambahan|extra)\b/.test(q)) {
        const reserveUsed = dailyHistory.filter(h => h.type === DataType.Cadangan);
        const reserveNotUsed = reserveDataPool.filter(r => !dailyNikSet.has(r.number) && !limitedNikSet.has(r.number));

        if (/\b(siapa|mana|apa|daftar|list)\b/.test(q) && /\b(belum|tidak|sisa|sedia|available)\b/.test(q)) {
            if (reserveNotUsed.length === 0) return `Semua data cadangan sudah digunakan atau limit pada ${dateStr}.`;
            return `### Data Cadangan Tersedia (${dateStr})\n` + 
                   reserveNotUsed.slice(0, 10).map(r => `- ${r.name}`).join('\n') +
                   (reserveNotUsed.length > 10 ? `\n\n*(Tersisa ${reserveNotUsed.length} data cadangan)*` : '');
        }

        if (reserveUsed.length === 0) return `Tidak ada penggunaan data cadangan pada tanggal ${dateStr}.`;
        return `Pada ${dateStr}, Anda telah menggunakan **${reserveUsed.length}** data cadangan:\n\n` +
               reserveUsed.map(r => `- ${r.name}`).join('\n');
    }

    // Limited Data
    if (/\b(limit|gagal|bermasalah|blokir|reject|merah)\b/.test(q)) {
        const dailyLimited = limitedNiks.filter(l => l.timestamp.toDate().toDateString() === selectedDate.toDateString());
        if (dailyLimited.length === 0) return `Tidak ada NIK yang ditandai limit pada tanggal ${dateStr}.`;
        
        return `### Daftar NIK Limit (${dateStr})\n` +
               `Total: **${dailyLimited.length}** orang\n\n` +
               dailyLimited.map(l => `- ${l.name}`).join('\n');
    }

    // Recap / Summary
    if (/\b(rekap|total|ringkasan|semua|hasil|input)\b/.test(q)) {
        const primaryCount = dailyHistory.filter(h => h.type === DataType.Utama).length;
        const reserveCount = dailyHistory.filter(h => h.type === DataType.Cadangan).length;
        const limitedCount = limitedNiks.filter(l => l.timestamp.toDate().toDateString() === selectedDate.toDateString()).length;

        return `📊 **Laporan Input ${dateStr}**\n` +
               `• Total Berhasil: ${dailyHistory.length}\n` +
               `• Data Utama: ${primaryCount}\n` +
               `• Data Cadangan: ${reserveCount}\n` +
               `• NIK Limit Baru: ${limitedCount}\n\n` +
               (primaryCount < primaryDataPool.length ? `Masih ada ${primaryDataPool.length - primaryCount - limitedCount} data utama yang bisa diinput.` : `Semua data utama telah diproses.`);
    }

    // General "Who" question if not caught above
    if (/\b(siapa|daftar|mana)\b/.test(q)) {
        if (dailyHistory.length === 0) return `Belum ada data yang diinput pada tanggal ${dateStr}.`;
        return `Berikut daftar orang yang diinput pada ${dateStr}:\n` +
               dailyHistory.slice(0, 15).map((h, i) => `${i + 1}. ${h.name} (${h.type})`).join('\n') +
               (dailyHistory.length > 15 ? `\n...dan ${dailyHistory.length - 15} lainnya.` : '');
    }

    return `Halo! Saya asisten data Anda. Coba tanya seperti ini:\n` +
           `• "Siapa saja yang belum diinput hari ini?"\n` +
           `• "Apakah [Nama Orang] sudah diinput?"\n` +
           `• "Berapa banyak data cadangan yang dipakai?"\n` +
           `• "Tampilkan rekap untuk tanggal ${dateStr}"`;
};
