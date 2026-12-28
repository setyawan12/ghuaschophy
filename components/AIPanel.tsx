
import React, { useState, useEffect } from 'react';
import Markdown from 'react-markdown';
import { SparklesIcon, SearchIcon, InfoIcon, AlertCircleIcon } from './Icons';
import { analyzeData, answerQuestion, AIAnalysisResult } from '../services/localAIService';
import type { HistoryItem, LimitedNik, DataItem } from '../types';

interface AIPanelProps {
    history: HistoryItem[];
    limitedNiks: LimitedNik[];
    selectedDate: Date;
    dbNiks: DataItem[];
}

const AIPanel: React.FC<AIPanelProps> = ({ history, limitedNiks, selectedDate, dbNiks }) => {
    const [query, setQuery] = useState('');
    const [aiResponse, setAiResponse] = useState<string | null>(null);
    const [analysis, setAnalysis] = useState<AIAnalysisResult[]>([]);

    useEffect(() => {
        const results = analyzeData(history, limitedNiks, selectedDate, dbNiks);
        setAnalysis(results);
        setAiResponse(null);
    }, [history, limitedNiks, selectedDate, dbNiks]);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;
        const response = answerQuestion(query, history, limitedNiks, selectedDate, dbNiks);
        setAiResponse(response);
    };

    return (
        <div className="space-y-8 animate-fadeIn">
            {/* AI Header */}
            <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-sky-900 rounded-3xl p-8 text-white shadow-2xl relative overflow-hidden border border-white/10">
                <div className="absolute top-0 right-0 w-64 h-64 bg-sky-500/10 rounded-full -mr-32 -mt-32 blur-3xl"></div>
                <div className="relative z-10">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="bg-white/10 p-3 rounded-2xl backdrop-blur-md border border-white/20 shadow-xl">
                            <SparklesIcon className="h-8 w-8 text-sky-300 animate-pulse" />
                        </div>
                        <div>
                            <h2 className="text-2xl lg:text-3xl font-black tracking-tight">AI ASSISTANT</h2>
                            <p className="text-sky-300/80 text-xs font-bold uppercase tracking-[0.3em] mt-1">Local Intelligence System</p>
                        </div>
                    </div>
                    <p className="text-slate-300 text-sm lg:text-base max-w-2xl leading-relaxed font-medium">
                        Menganalisis pola input secara otomatis untuk mendeteksi data yang terlewat, penggunaan cadangan, dan status limit secara real-time.
                    </p>
                </div>
            </div>

            {/* Analysis Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {analysis.map((item, idx) => (
                    <div 
                        key={idx} 
                        className={`p-6 rounded-2xl border shadow-sm flex flex-col gap-4 transition-all hover:shadow-md hover:-translate-y-1 ${
                            item.type === 'missed_primary' ? 'bg-amber-50 border-amber-100 text-amber-900' :
                            item.type === 'limited' ? 'bg-rose-50 border-rose-100 text-rose-900' :
                            item.type === 'reserve_usage' ? 'bg-indigo-50 border-indigo-100 text-indigo-900' :
                            'bg-emerald-50 border-emerald-100 text-emerald-900'
                        }`}
                    >
                        <div className={`p-2.5 rounded-xl w-fit ${
                            item.type === 'missed_primary' ? 'bg-amber-100' :
                            item.type === 'limited' ? 'bg-rose-100' :
                            item.type === 'reserve_usage' ? 'bg-indigo-100' :
                            'bg-emerald-100'
                        }`}>
                            {item.type === 'missed_primary' ? <AlertCircleIcon className="h-5 w-5 text-amber-600" /> :
                             item.type === 'limited' ? <AlertCircleIcon className="h-5 w-5 text-rose-600" /> :
                             <InfoIcon className="h-5 w-5 text-emerald-600" />}
                        </div>
                        <div>
                            <p className="font-black text-[10px] uppercase tracking-[0.2em] opacity-50 mb-1">
                                {item.type === 'missed_primary' ? 'Terlewat' :
                                 item.type === 'limited' ? 'Limit' :
                                 item.type === 'reserve_usage' ? 'Cadangan' :
                                 'Summary'}
                            </p>
                            <p className="font-bold leading-tight text-sm lg:text-base">{item.content}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Chat/Query Box */}
            <div className="card border-none shadow-xl shadow-slate-200/50 overflow-hidden">
                <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <SearchIcon className="h-5 w-5 text-sky-600" />
                        <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest">Tanya Asisten</h3>
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Local NLP v1.2</span>
                </div>
                <div className="p-6 lg:p-8 space-y-6">
                    <form onSubmit={handleSearch} className="flex gap-3">
                        <input 
                            type="text" 
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Tanya sesuatu tentang data hari ini..."
                            className="flex-grow px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none transition-all font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-medium"
                        />
                        <button 
                            type="submit"
                            className="bg-slate-900 hover:bg-black text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-xs transition-all shadow-lg active:scale-95"
                        >
                            Kirim
                        </button>
                    </form>

                    {aiResponse && (
                        <div className="bg-sky-50/50 border border-sky-100 rounded-3xl p-6 lg:p-8 animate-fadeIn relative overflow-hidden">
                            <div className="absolute top-0 left-0 w-1 h-full bg-sky-500"></div>
                            <div className="flex items-start gap-4">
                                <div className="bg-sky-100 p-2.5 rounded-xl shadow-sm">
                                    <SparklesIcon className="h-5 w-5 text-sky-600" />
                                </div>
                                <div className="text-slate-700 leading-relaxed prose prose-slate prose-sm lg:prose-base max-w-none prose-p:font-medium prose-strong:font-black prose-strong:text-sky-700">
                                    <Markdown>{aiResponse}</Markdown>
                                </div>
                            </div>
                        </div>
                    )}

                    {!aiResponse && (
                        <div className="space-y-4">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Saran Pertanyaan</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {[
                                    "Data utama yang ketinggalan hari ini?",
                                    "Berapa data cadangan yang dipakai?",
                                    "Siapa saja yang limit hari ini?",
                                    "Tampilkan rekap total input"
                                ].map((suggestion, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => {
                                            setQuery(suggestion);
                                            const response = answerQuestion(suggestion, history, limitedNiks, selectedDate, dbNiks);
                                            setAiResponse(response);
                                        }}
                                        className="text-left text-xs font-bold text-slate-600 hover:text-sky-600 hover:bg-sky-50 p-4 rounded-2xl border border-slate-100 hover:border-sky-100 transition-all group flex items-center justify-between"
                                    >
                                        <span>"{suggestion}"</span>
                                        <SearchIcon className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AIPanel;
