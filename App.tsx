
import React, { useState, useEffect, useCallback } from 'react';
import { db } from './firebase';
import { collection, getDocs, addDoc, deleteDoc, doc, query, where, Timestamp, writeBatch, orderBy } from 'firebase/firestore';
import { PRIMARY_DATA, RESERVE_DATA } from './constants';
import type { DataItem, HistoryItem, LimitedNik, EntryLog, EntryCount, ToastMessage } from './types';
import { DataType } from './types';
import Header from './components/Header';
import DisplayBox from './components/DisplayBox';
import HistoryPanel from './components/HistoryPanel';
import LimitedPanel from './components/LimitedPanel';
import TrackerPanel from './components/TrackerPanel';
import ManualInputPanel from './components/ManualInputPanel';
import AIPanel from './components/AIPanel';
import DatabaseManagerPanel from './components/DatabaseManagerPanel';
import SettingsPanel from './components/SettingsPanel';
import Footer from './components/Footer';
import Toast from './components/Toast';
import { ClockIcon, ChartBarIcon, DocumentDuplicateIcon, PlusCircleIcon, SparklesIcon, ServerIcon, ExclamationTriangleIcon, CogIcon } from './components/Icons';

const App: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'input' | 'rekap' | 'manual' | 'ai' | 'database' | 'settings'>('input');
    const [dbNiks, setDbNiks] = useState<(DataItem & { id?: string })[]>([]);
    const [availableData, setAvailableData] = useState<DataItem[]>([]);
    const [currentDataItem, setCurrentDataItem] = useState<DataItem | null>(null);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [weeklyHistory, setWeeklyHistory] = useState<HistoryItem[]>([]);
    const [todayDateStr, setTodayDateStr] = useState<string>(() => new Date().toDateString());
    const [isLimitingPrevious, setIsLimitingPrevious] = useState<boolean>(false);
    const [limitedNiks, setLimitedNiks] = useState<LimitedNik[]>([]);
    const [entryCounts, setEntryCounts] = useState<EntryCount[]>([]);
    const [target, setTarget] = useState<string>(() => localStorage.getItem('nikAppTarget') ?? '');
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [toast, setToast] = useState<ToastMessage | null>(null);
    const [usingReserveData, setUsingReserveData] = useState<boolean>(false);
    const [firebaseError, setFirebaseError] = useState<string | null>(null);
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [resetDayIndex, setResetDayIndex] = useState<number>(() => {
        const saved = localStorage.getItem('nikAppResetDayIndex');
        return saved !== null ? parseInt(saved, 10) : 1; // 1 = Senin
    });

    useEffect(() => {
        localStorage.setItem('nikAppResetDayIndex', resetDayIndex.toString());
    }, [resetDayIndex]);
    
    useEffect(() => {
        localStorage.setItem('nikAppTarget', target);
    }, [target]);

    const validNumericTarget = parseInt(target, 10);
    const numericTarget = isNaN(validNumericTarget) ? 0 : validNumericTarget;

    const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
    }, []);

    // Prosedural Success Sound menggunakan Web Audio API
    const playSuccessSound = useCallback(() => {
        try {
            const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const now = audioCtx.currentTime;

            // Voice 1: Nada Utama (Pitch Sweep)
            const osc1 = audioCtx.createOscillator();
            const gain1 = audioCtx.createGain();
            osc1.connect(gain1);
            gain1.connect(audioCtx.destination);
            
            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(523.25, now); // C5
            osc1.frequency.exponentialRampToValueAtTime(1046.50, now + 0.15); // C6
            
            gain1.gain.setValueAtTime(0.08, now);
            gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

            // Voice 2: Nada Harmoni Kelima (Kombinasi merdu dengan jeda sedikit)
            const osc2 = audioCtx.createOscillator();
            const gain2 = audioCtx.createGain();
            osc2.connect(gain2);
            gain2.connect(audioCtx.destination);
            
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(783.99, now + 0.05); // G5
            
            gain2.gain.setValueAtTime(0.05, now + 0.05);
            gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

            osc1.start(now);
            osc1.stop(now + 0.25);
            
            osc2.start(now + 0.05);
            osc2.stop(now + 0.25);
        } catch (e) {
            console.warn("Audio feedback failed:", e);
        }
    }, []);

    const handleFirestoreError = useCallback((error: any, action: string) => {
        console.error(`Error during ${action}:`, error);
        if (error?.code === 'permission-denied') {
            const errorMessage = `Gagal ${action}: Izin Firebase ditolak. Periksa Aturan Keamanan Anda.`;
            showToast(errorMessage, 'error');
            if (!firebaseError) {
                 setFirebaseError(
                    "Operasi gagal: Izin ditolak oleh Firebase. Ini bukan bug aplikasi, melainkan masalah konfigurasi pada proyek Firebase Anda."
                );
            }
        } else {
            showToast(`Gagal ${action}. Lihat konsol untuk detail.`, 'error');
        }
    }, [showToast, firebaseError]);

    const getMonthDateRange = () => {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        return { startOfMonth, endOfMonth };
    };

    const getWeeklyDateRange = useCallback((refDate: Date = new Date(), dayIndex: number = resetDayIndex) => {
        const date = new Date(refDate);
        date.setHours(0, 0, 0, 0);
        const currentDay = date.getDay();
        let diff = currentDay - dayIndex;
        if (diff < 0) {
            diff += 7;
        }
        const startOfWeek = new Date(date);
        startOfWeek.setDate(date.getDate() - diff);
        startOfWeek.setHours(0, 0, 0, 0);
        
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);
        
        return { startOfWeek, endOfWeek };
    }, [resetDayIndex]);

    const fetchHistoryForDate = useCallback(async (date: Date) => {
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);

        try {
            const historyQuery = query(
                collection(db, "gas_entries"),
                where("timestamp", ">=", startOfDay),
                where("timestamp", "<=", endOfDay),
                orderBy("timestamp", "desc")
            );
            const historySnapshot = await getDocs(historyQuery);
            const fetchedHistory = historySnapshot.docs.map(doc => {
                const data = doc.data() as EntryLog;
                return { ...data, id: doc.id };
            });
            setHistory(fetchedHistory);
        } catch (error) {
            handleFirestoreError(error, 'mengambil riwayat harian');
        }
    }, [handleFirestoreError]);

    const fetchWeeklyHistory = useCallback(async () => {
        const { startOfWeek, endOfWeek } = getWeeklyDateRange(new Date(), resetDayIndex);
        try {
            const weeklyQuery = query(
                collection(db, "gas_entries"),
                where("timestamp", ">=", Timestamp.fromDate(startOfWeek)),
                where("timestamp", "<=", Timestamp.fromDate(endOfWeek)),
                orderBy("timestamp", "desc")
            );
            const weeklySnapshot = await getDocs(weeklyQuery);
            const fetchedWeekly = weeklySnapshot.docs.map(doc => {
                const data = doc.data() as EntryLog;
                return { ...data, id: doc.id };
            });
            setWeeklyHistory(fetchedWeekly);
        } catch (error) {
            console.error("Error fetching weekly history:", error);
        }
    }, [getWeeklyDateRange, resetDayIndex]);

    useEffect(() => {
        fetchHistoryForDate(selectedDate);
        fetchWeeklyHistory();
    }, [selectedDate, fetchHistoryForDate, fetchWeeklyHistory]);

    useEffect(() => {
        const syncToday = () => {
            const current = new Date().toDateString();
            setTodayDateStr(prev => (prev === current ? prev : current));
        };
        const interval = setInterval(syncToday, 30000);
        window.addEventListener('focus', syncToday);
        document.addEventListener('visibilitychange', syncToday);
        return () => {
            clearInterval(interval);
            window.removeEventListener('focus', syncToday);
            document.removeEventListener('visibilitychange', syncToday);
        };
    }, []);

    const lastCopiedItem = weeklyHistory.find(
        item => item.timestamp.toDate().toDateString() === todayDateStr
    ) ?? null;

    const initializeAppData = useCallback(async () => {
        setIsLoading(true);
        setFirebaseError(null);
        const { startOfMonth, endOfMonth } = getMonthDateRange();
        const { startOfWeek, endOfWeek } = getWeeklyDateRange(new Date(), resetDayIndex);

        try {
            // Fetch Limited NIKs (berlaku 1 bulan penuh)
            const limitedNiksQuery = query(
                collection(db, "limited_niks"),
                where("timestamp", ">=", startOfMonth),
                where("timestamp", "<=", endOfMonth)
            );
            const limitedNiksSnapshot = await getDocs(limitedNiksQuery);
            const fetchedLimitedNiks = limitedNiksSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as LimitedNik));
            setLimitedNiks(fetchedLimitedNiks);
            const limitedNikNumbers = new Set(fetchedLimitedNiks.map(nik => nik.number));

            // Fetch Entry Logs for Tracker
            const entriesQuery = query(
                collection(db, "gas_entries"),
                where("timestamp", ">=", startOfMonth),
                where("timestamp", "<=", endOfMonth)
            );
            const entriesSnapshot = await getDocs(entriesQuery);
            const entries = entriesSnapshot.docs.map(doc => doc.data() as EntryLog);
            
            const counts: { [key: string]: EntryCount } = {};
            entries.forEach(entry => {
                if (!counts[entry.number]) {
                    counts[entry.number] = { number: entry.number, name: entry.name, count: 0 };
                }
                counts[entry.number].count++;
            });
            const sortedCounts = Object.values(counts).sort((a, b) => b.count - a.count);
            setEntryCounts(sortedCounts);

            // Fetch All Database NIKs from Firestore
            const dbNiksRef = collection(db, "db_niks");
            let dbNiksSnapshot = await getDocs(dbNiksRef);
            let fetchedDbNiks: (DataItem & { id?: string })[] = [];

            if (dbNiksSnapshot.empty) {
                // Seed database with initial PRIMARY_DATA and RESERVE_DATA
                const batch = writeBatch(db);
                const allInitialData = [...PRIMARY_DATA, ...RESERVE_DATA];
                
                allInitialData.forEach(item => {
                    const docRef = doc(dbNiksRef, item.number);
                    batch.set(docRef, item);
                });
                await batch.commit();

                // Re-fetch after seeding
                dbNiksSnapshot = await getDocs(dbNiksRef);
            }

            fetchedDbNiks = dbNiksSnapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as DataItem & { id?: string }));

            // Otomatis bersihkan duplikat jika ada
            const seenNumbers = new Set<string>();
            const duplicatesToDelete: string[] = [];
            
            fetchedDbNiks.forEach(item => {
                if (seenNumbers.has(item.number)) {
                    if (item.id) {
                        duplicatesToDelete.push(item.id);
                    }
                } else {
                    seenNumbers.add(item.number);
                }
            });

            if (duplicatesToDelete.length > 0) {
                const deleteBatch = writeBatch(db);
                duplicatesToDelete.forEach(id => {
                    deleteBatch.delete(doc(db, "db_niks", id));
                });
                await deleteBatch.commit();
                
                // Perbarui fetchedDbNiks setelah dibersihkan
                fetchedDbNiks = fetchedDbNiks.filter(item => !duplicatesToDelete.includes(item.id || ''));
            }
            
            setDbNiks(fetchedDbNiks);

            // Shuffling logic for better randomness
            const shuffleArray = (array: DataItem[]) => {
                const arr = [...array];
                for (let i = arr.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [arr[i], arr[j]] = [arr[j], arr[i]];
                }
                return arr;
            };

            const dbPrimary = fetchedDbNiks.filter(item => item.type === DataType.Utama);
            const dbReserve = fetchedDbNiks.filter(item => item.type === DataType.Cadangan);

            // Filter out NIKs that have already been entered during the current weekly period (startOfWeek - endOfWeek)
            const weeklyUsedNikNumbers = new Set(
                entries
                    .filter(entry => {
                        const entryDate = entry.timestamp.toDate();
                        return entryDate >= startOfWeek && entryDate <= endOfWeek;
                    })
                    .map(entry => entry.number)
            );

            const availablePrimary = shuffleArray(dbPrimary.filter(item => !limitedNikNumbers.has(item.number) && !weeklyUsedNikNumbers.has(item.number)));
            
            if (availablePrimary.length > 0) {
                setAvailableData(availablePrimary);
                setUsingReserveData(false);
            } else {
                const availableReserve = shuffleArray(dbReserve.filter(item => !limitedNikNumbers.has(item.number) && !weeklyUsedNikNumbers.has(item.number)));
                setAvailableData(availableReserve);
                setUsingReserveData(true);
                if (availableReserve.length > 0) {
                    showToast("Data utama minggu ini habis, beralih ke data cadangan.", 'info');
                }
            }
        } catch (error: any) {
            handleFirestoreError(error, 'mengambil data bulanan');
            setAvailableData([...PRIMARY_DATA]); // fallback
            setDbNiks([...PRIMARY_DATA, ...RESERVE_DATA]);
        } finally {
            setIsLoading(false);
        }
    }, [showToast, handleFirestoreError, resetDayIndex, getWeeklyDateRange]);

    useEffect(() => {
        initializeAppData();
        fetchHistoryForDate(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedDate, initializeAppData, fetchHistoryForDate]);
    
    const pickNextRandomItem = useCallback(() => {
        setAvailableData(currentPool => {
            let pool = [...currentPool];
            if (pool.length === 0) {
                const limitedNikNumbers = new Set(limitedNiks.map(nik => nik.number));
                
                if (!usingReserveData) {
                    const dbReserve = dbNiks.filter(item => item.type === DataType.Cadangan);
                    const freshReserve = dbReserve.filter(item => !limitedNikNumbers.has(item.number) && !history.find(h => h.number === item.number));
                    if (freshReserve.length > 0) {
                        setUsingReserveData(true);
                        showToast("Beralih ke data cadangan.", 'info');
                        pool = freshReserve;
                    } else {
                        // Both primary and reserve are exhausted!
                        // Refill with all active primary data (excluding limited ones) so they can restart the cycle
                        const dbPrimary = dbNiks.filter(item => item.type === DataType.Utama);
                        const refillPrimary = dbPrimary.filter(item => !limitedNikNumbers.has(item.number));
                        if (refillPrimary.length > 0) {
                            setUsingReserveData(false);
                            showToast("Semua data telah digunakan. Mengulang data utama (tidak termasuk limit).", 'info');
                            pool = refillPrimary;
                        } else {
                            const refillReserve = dbReserve.filter(item => !limitedNikNumbers.has(item.number));
                            if (refillReserve.length > 0) {
                                setUsingReserveData(true);
                                showToast("Semua data telah digunakan. Mengulang data cadangan (tidak termasuk limit).", 'info');
                                pool = refillReserve;
                            }
                        }
                    }
                } else {
                    // We were using reserve data, and now it's exhausted!
                    // Refill with all active primary data (excluding limited ones) so they can restart the cycle
                    const dbPrimary = dbNiks.filter(item => item.type === DataType.Utama);
                    const refillPrimary = dbPrimary.filter(item => !limitedNikNumbers.has(item.number));
                    if (refillPrimary.length > 0) {
                        setUsingReserveData(false);
                        showToast("Semua data telah digunakan. Mengulang data utama (tidak termasuk limit).", 'info');
                        pool = refillPrimary;
                    } else {
                        const dbReserve = dbNiks.filter(item => item.type === DataType.Cadangan);
                        const refillReserve = dbReserve.filter(item => !limitedNikNumbers.has(item.number));
                        if (refillReserve.length > 0) {
                            setUsingReserveData(true);
                            showToast("Semua data telah digunakan. Mengulang data cadangan (tidak termasuk limit).", 'info');
                            pool = refillReserve;
                        }
                    }
                }
            }

            if (pool.length === 0) {
                setCurrentDataItem(null);
                showToast("Semua data telah digunakan.", 'error');
                return [];
            }

            const randomIndex = Math.floor(Math.random() * pool.length);
            const selected = pool[randomIndex];
            setCurrentDataItem(selected);
            
            pool.splice(randomIndex, 1);
            return pool;
        });
    }, [usingReserveData, limitedNiks, history, showToast, dbNiks]);

    useEffect(() => {
        if (!isLoading && availableData.length > 0 && !currentDataItem) {
            pickNextRandomItem();
        }
    }, [isLoading, availableData, currentDataItem, pickNextRandomItem]);

    const handleCopyAndNext = async () => {
        if (!currentDataItem || (numericTarget > 0 && weeklyHistory.length >= numericTarget)) return;

        const textToCopy = `${currentDataItem.number} (${currentDataItem.name})`;
        try {
            await navigator.clipboard.writeText(textToCopy);
            
            const newEntryData = {
                ...currentDataItem,
                timestamp: Timestamp.now()
            };
            const docRef = await addDoc(collection(db, "gas_entries"), newEntryData);

            const newHistoryItem: HistoryItem = { ...newEntryData, id: docRef.id };

            setWeeklyHistory(prev => [newHistoryItem, ...prev]);

            const isToday = selectedDate.toDateString() === new Date().toDateString();
            if (isToday) {
                 setHistory(prev => [newHistoryItem, ...prev]);
            }

            setEntryCounts(prev => {
                const existing = prev.find(e => e.number === currentDataItem.number);
                let newCounts;
                if (existing) {
                    newCounts = prev.map(e => e.number === currentDataItem.number ? { ...e, count: e.count + 1 } : e);
                } else {
                    newCounts = [...prev, { number: currentDataItem.number, name: currentDataItem.name, count: 1 }];
                }
                return newCounts.sort((a, b) => b.count - a.count);
            });

            // Putar suara bip sukses
            playSuccessSound();
            
            showToast("Teks berhasil disalin!", 'success');
            pickNextRandomItem();
        } catch (error) {
            handleFirestoreError(error, 'menyimpan data');
        }
    };

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
                if (activeTab === 'input') {
                    // Check if focused in an input/textarea and let type/copy if there's selected text inside
                    const activeElement = document.activeElement;
                    const isInput = activeElement && (
                        activeElement.tagName === 'INPUT' || 
                        activeElement.tagName === 'TEXTAREA' || 
                        (activeElement instanceof HTMLElement && activeElement.isContentEditable)
                    );
                    
                    if (isInput) {
                        const selection = window.getSelection()?.toString();
                        // If they actually selected text within input, we don't intercept standard copy
                        if (selection && selection.length > 0) {
                            return;
                        }
                    }

                    e.preventDefault();
                    handleCopyAndNext();
                }
            }
        };

        window.addEventListener('keydown', handleKeyDown, { capture: true });
        return () => {
            window.removeEventListener('keydown', handleKeyDown, { capture: true });
        };
    }, [activeTab, handleCopyAndNext]);

    const handleSkip = () => {
        if (!currentDataItem) return;
        pickNextRandomItem();
    };

    const handleLimitPreviousAndCopy = async () => {
        if (!lastCopiedItem || !currentDataItem || isLimitingPrevious) return;

        const prevItem = lastCopiedItem;
        const itemToCopy = currentDataItem;
        const textToCopy = `${itemToCopy.number} (${itemToCopy.name})`;

        setIsLimitingPrevious(true);
        try {
            await navigator.clipboard.writeText(textToCopy);

            const batch = writeBatch(db);
            const entryToDeleteRef = doc(db, "gas_entries", prevItem.id);
            batch.delete(entryToDeleteRef);

            const limitedNikRef = doc(collection(db, "limited_niks"));
            const newLimitedNikData = {
                number: prevItem.number,
                name: prevItem.name,
                timestamp: Timestamp.now()
            };
            batch.set(limitedNikRef, newLimitedNikData);

            const newEntryRef = doc(collection(db, "gas_entries"));
            const newEntryData = {
                ...itemToCopy,
                timestamp: Timestamp.now()
            };
            batch.set(newEntryRef, newEntryData);

            await batch.commit();

            const newHistoryItem: HistoryItem = { ...newEntryData, id: newEntryRef.id };
            const newLimitedNik: LimitedNik = { ...newLimitedNikData, id: limitedNikRef.id };

            const isToday = selectedDate.toDateString() === new Date().toDateString();
            setHistory(prev => {
                const filtered = prev.filter(item => item.id !== prevItem.id);
                return isToday ? [newHistoryItem, ...filtered] : filtered;
            });
            setWeeklyHistory(prev => [newHistoryItem, ...prev.filter(item => item.id !== prevItem.id)]);
            setLimitedNiks(prev => [...prev, newLimitedNik]);

            setEntryCounts(prevCounts => {
                let updated = [...prevCounts];
                const entryDate = prevItem.timestamp.toDate();
                const now = new Date();
                if (entryDate.getFullYear() === now.getFullYear() && entryDate.getMonth() === now.getMonth()) {
                    updated = updated
                        .map(item => item.number === prevItem.number ? { ...item, count: item.count - 1 } : item)
                        .filter(item => item.count > 0);
                }
                const existing = updated.find(e => e.number === itemToCopy.number);
                if (existing) {
                    updated = updated.map(e => e.number === itemToCopy.number ? { ...e, count: e.count + 1 } : e);
                } else {
                    updated.push({ number: itemToCopy.number, name: itemToCopy.name, count: 1 });
                }
                return updated.sort((a, b) => b.count - a.count);
            });

            playSuccessSound();
            showToast(`${prevItem.name} masuk Limit. ${itemToCopy.name} berhasil disalin!`, 'success');
            pickNextRandomItem();
        } catch (error) {
            handleFirestoreError(error, 'melimitkan NIK sebelumnya & menyalin data baru');
        } finally {
            setIsLimitingPrevious(false);
        }
    };

    const handleMarkHistoryItemAsFailed = async (historyItem: HistoryItem) => {
        if (!historyItem) {
            showToast("Item riwayat tidak ditemukan untuk ditandai gagal.", 'error');
            return;
        }

        try {
            const batch = writeBatch(db);
            const entryToDeleteRef = doc(db, "gas_entries", historyItem.id);
            batch.delete(entryToDeleteRef);

            const limitedNikRef = doc(collection(db, "limited_niks"));
            const newLimitedNikData = {
                number: historyItem.number,
                name: historyItem.name,
                timestamp: Timestamp.now()
            };
            batch.set(limitedNikRef, newLimitedNikData);
            
            await batch.commit();
    
            setHistory(prev => prev.filter(item => item.id !== historyItem.id));
            setWeeklyHistory(prev => prev.filter(item => item.id !== historyItem.id));
            const newLimitedNik: LimitedNik = { ...newLimitedNikData, id: limitedNikRef.id };
            setLimitedNiks(prev => [...prev, newLimitedNik]);
    
            const entryDate = historyItem.timestamp.toDate();
            const now = new Date();
            if (entryDate.getFullYear() === now.getFullYear() && entryDate.getMonth() === now.getMonth()) {
                setEntryCounts(prevCounts => {
                    return prevCounts.map(item =>
                        item.number === historyItem.number ? { ...item, count: item.count - 1 } : item
                    ).filter(item => item.count > 0).sort((a, b) => b.count - a.count);
                });
            }
            
            showToast("Item ditandai gagal & dipindahkan ke NIK Limit.", 'success');
        } catch (error) {
            handleFirestoreError(error, 'menandai NIK sebagai limit');
        }
    };

    const handleDeleteFromHistory = (id: string) => {
        const itemToRestore = history.find(item => item.id === id);
        if (itemToRestore) {
            setHistory(prev => prev.filter(item => item.id !== id));
            setWeeklyHistory(prev => prev.filter(item => item.id !== id));
            setAvailableData(prev => [...prev, { number: itemToRestore.number, name: itemToRestore.name, type: itemToRestore.type }]);
            showToast("Item dihapus dari riwayat & dikembalikan.", 'info');
        }
    };

    const handleDeleteFromLimited = async (nikId: string) => {
        try {
            await deleteDoc(doc(db, "limited_niks", nikId));
            const nikToRestore = limitedNiks.find(nik => nik.id === nikId);
            setLimitedNiks(prev => prev.filter(nik => nik.id !== nikId));

            if (nikToRestore) {
                const originalItem = dbNiks.find(d => d.number === nikToRestore.number);
                if (originalItem) {
                    setAvailableData(prev => [...prev, originalItem]);
                }
            }
            showToast("NIK dihapus dari daftar limit.", 'success');
        } catch (error) {
            handleFirestoreError(error, 'menghapus NIK dari daftar limit');
        }
    };

    const handleDecrementEntry = async (nikNumber: string) => {
        try {
            const { startOfMonth, endOfMonth } = getMonthDateRange();
            const entriesQuery = query(
                collection(db, "gas_entries"),
                where("number", "==", nikNumber)
            );
            const entrySnapshot = await getDocs(entriesQuery);

            if (entrySnapshot.empty) {
                showToast("Tidak ada entri yang cocok untuk dihapus.", 'info');
                return;
            }

            const docsInMonth = entrySnapshot.docs
                .map(doc => ({ id: doc.id, data: doc.data() as EntryLog }))
                .filter(doc => {
                    const timestamp = doc.data.timestamp.toDate();
                    return timestamp >= startOfMonth && timestamp <= endOfMonth;
                });

            if (docsInMonth.length === 0) {
                showToast("Tidak ada entri yang cocok untuk dihapus bulan ini.", 'info');
                return;
            }
            
            docsInMonth.sort((a, b) => b.data.timestamp.toMillis() - a.data.timestamp.toMillis());
            const docToDelete = docsInMonth[0];
            await deleteDoc(doc(db, "gas_entries", docToDelete.id));

            setEntryCounts(prevCounts => {
                const updatedCounts = prevCounts.map(item => 
                    item.number === nikNumber ? { ...item, count: item.count - 1 } : item
                ).filter(item => item.count > 0);
                return updatedCounts.sort((a, b) => b.count - a.count);
            });

            if (docToDelete.data.timestamp.toDate().toDateString() === selectedDate.toDateString()) {
                setHistory(prev => prev.filter(h => h.id !== docToDelete.id));
            }
            setWeeklyHistory(prev => prev.filter(h => h.id !== docToDelete.id));

            showToast("Satu entri berhasil dihapus.", 'success');
        } catch (error) {
            handleFirestoreError(error, 'menghapus entri');
        }
    };

    const handleResetLimitedNiks = async (start: Date, end: Date) => {
        try {
            const q = query(
                collection(db, "limited_niks"),
                where("timestamp", ">=", Timestamp.fromDate(start)),
                where("timestamp", "<=", Timestamp.fromDate(end))
            );
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);
            snapshot.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();
            setLimitedNiks([]);
            showToast("Daftar NIK Limit berhasil di-reset.", 'success');
            initializeAppData(); // Refresh available pool
        } catch (error) {
            handleFirestoreError(error, 'reset NIK limit');
        }
    };

    const handleResetAllEntries = async (start: Date, end: Date) => {
        try {
            const q = query(
                collection(db, "gas_entries"),
                where("timestamp", ">=", Timestamp.fromDate(start)),
                where("timestamp", "<=", Timestamp.fromDate(end))
            );
            const snapshot = await getDocs(q);
            const batch = writeBatch(db);
            snapshot.docs.forEach((d) => batch.delete(d.ref));
            await batch.commit();
            setHistory([]);
            setWeeklyHistory([]);
            setEntryCounts([]);
            showToast("Semua entri berhasil dihapus.", 'success');
        } catch (error) {
            handleFirestoreError(error, 'reset entri');
        }
    };

    const handleAddDbNik = async (newNik: Omit<DataItem, 'id'>): Promise<boolean> => {
        try {
            const docRef = await addDoc(collection(db, "db_niks"), newNik);
            const addedNik = { ...newNik, id: docRef.id };
            setDbNiks(prev => [...prev, addedNik]);
            
            const limitedNikNumbers = new Set(limitedNiks.map(nik => nik.number));
            const isLimited = limitedNikNumbers.has(newNik.number);
            
            if (!isLimited) {
                if ((newNik.type === DataType.Utama && !usingReserveData) || 
                    (newNik.type === DataType.Cadangan && usingReserveData)) {
                    setAvailableData(prev => [...prev, addedNik]);
                }
            }
            
            showToast("NIK baru berhasil ditambahkan ke database!", 'success');
            return true;
        } catch (error) {
            handleFirestoreError(error, 'menambahkan NIK ke database');
            return false;
        }
    };

    const handleDeleteDbNik = async (id: string): Promise<boolean> => {
        try {
            await deleteDoc(doc(db, "db_niks", id));
            const removedItem = dbNiks.find(item => item.id === id);
            setDbNiks(prev => prev.filter(item => item.id !== id));
            
            if (removedItem) {
                setAvailableData(prev => prev.filter(item => item.number !== removedItem.number));
                if (currentDataItem?.number === removedItem.number) {
                    pickNextRandomItem();
                }
            }
            
            showToast("NIK berhasil dihapus dari database!", 'success');
            return true;
        } catch (error) {
            handleFirestoreError(error, 'menghapus NIK dari database');
            return false;
        }
    };

    const formatDateForInput = (date: Date) => {
        const d = new Date(date);
        const year = d.getFullYear();
        const month = (`0${d.getMonth() + 1}`).slice(-2);
        const day = (`0${d.getDate()}`).slice(-2);
        return `${year}-${month}-${day}`;
    };

    const totalUtama = dbNiks.length > 0 ? dbNiks.filter(item => item.type === DataType.Utama).length : PRIMARY_DATA.length;
    const totalCadangan = dbNiks.length > 0 ? dbNiks.filter(item => item.type === DataType.Cadangan).length : RESERVE_DATA.length;

    const usedUtamaCount = weeklyHistory.filter(item => {
        if (item.type) return item.type === DataType.Utama;
        const found = dbNiks.find(d => d.number === item.number);
        return found ? found.type === DataType.Utama : true;
    }).length;

    const usedCadanganCount = weeklyHistory.filter(item => {
        if (item.type) return item.type === DataType.Cadangan;
        const found = dbNiks.find(d => d.number === item.number);
        return found ? found.type === DataType.Cadangan : false;
    }).length;

    const limitedUtamaCount = limitedNiks.filter(lim => {
        const found = dbNiks.find(d => d.number === lim.number);
        if (found) return found.type === DataType.Utama;
        return PRIMARY_DATA.some(p => p.number === lim.number);
    }).length;

    const limitedCadanganCount = limitedNiks.filter(lim => {
        const found = dbNiks.find(d => d.number === lim.number);
        if (found) return found.type === DataType.Cadangan;
        return RESERVE_DATA.some(r => r.number === lim.number);
    }).length;

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
            <Header />
            
            {/* Navigation Tabs */}
            <div className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
                <div className="container mx-auto px-4 lg:px-8">
                    <div className="flex overflow-x-auto no-scrollbar py-2 gap-2">
                        <button 
                            onClick={() => setActiveTab('input')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'input' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <DocumentDuplicateIcon className="h-4 w-4" />
                            Menu Input
                        </button>
                        <button 
                            onClick={() => setActiveTab('manual')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'manual' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <PlusCircleIcon className="h-4 w-4" />
                            Input Manual
                        </button>
                        <button 
                            onClick={() => setActiveTab('rekap')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'rekap' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <ChartBarIcon className="h-4 w-4" />
                            Rekap Entri
                        </button>
                        <button 
                            onClick={() => setActiveTab('ai')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'ai' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <SparklesIcon className="h-4 w-4" />
                            AI Assistant
                        </button>
                        <button 
                            onClick={() => setActiveTab('database')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'database' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <ServerIcon className="h-4 w-4" />
                            Database NIK
                        </button>
                        <button 
                            onClick={() => setActiveTab('settings')}
                            className={`flex items-center gap-2 py-3 px-5 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'settings' ? 'bg-sky-50 text-sky-600 shadow-sm ring-1 ring-sky-200' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}
                        >
                            <CogIcon className="h-4 w-4" />
                            Pengaturan
                        </button>
                    </div>
                </div>
            </div>

            <main className="flex-grow container mx-auto p-4 lg:p-6 space-y-6">
                {firebaseError && (
                    <div className="bg-rose-50 border border-rose-200 text-rose-900 p-6 rounded-3xl shadow-md space-y-4 animate-fadeIn" role="alert">
                        <div className="flex items-start gap-3">
                            <div className="bg-rose-100 p-2.5 rounded-2xl text-rose-600">
                                <ExclamationTriangleIcon className="h-6 w-6" />
                            </div>
                            <div>
                                <h4 className="text-lg font-black tracking-tight uppercase text-rose-800">Aksi Diperlukan: Perbarui Aturan Keamanan Firebase</h4>
                                <p className="text-xs text-rose-500 font-bold uppercase tracking-wider mt-0.5">Firebase Security Rules Update Required</p>
                            </div>
                        </div>
                        
                        <div className="space-y-3 text-sm text-slate-700 leading-relaxed font-medium pl-1">
                            <p>
                                <strong>Mengapa ini terjadi?</strong> Anda baru saja menambahkan fitur <strong>Kelola Database NIK</strong>. Fitur ini menggunakan tabel/koleksi baru bernama <code className="bg-rose-100/50 text-rose-700 px-1.5 py-0.5 rounded-md font-mono text-xs font-bold">db_niks</code> di Firestore.
                            </p>
                            <p>
                                Karena koleksi ini baru, aturan keamanan (Security Rules) di Firebase Console Anda belum mengizinkan akses ke koleksi tersebut, sehingga menghasilkan error <code className="bg-rose-100/50 text-rose-700 px-1.5 py-0.5 rounded-md font-mono text-xs font-bold">Missing or insufficient permissions</code>.
                            </p>
                            
                            <div className="bg-white border border-rose-100 p-4 rounded-2xl space-y-3 shadow-sm mt-4">
                                <p className="font-bold text-slate-800 text-xs uppercase tracking-wider">Langkah-langkah untuk memperbaikinya:</p>
                                <ol className="list-decimal list-inside space-y-2 text-xs font-medium text-slate-600">
                                    <li>Buka halaman aturan Firestore Anda dengan menekan tombol di bawah.</li>
                                    <li>Salin seluruh kode aturan keamanan baru di bawah ini.</li>
                                    <li>Hapus aturan lama Anda, tempelkan aturan baru ini, lalu klik tombol <strong className="text-sky-600 font-black">Publish</strong> di Firebase Console Anda.</li>
                                </ol>
                                
                                <div className="mt-3">
                                    <a 
                                        href="https://console.firebase.google.com/project/nikkk-60cce/firestore/rules" 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="inline-flex items-center gap-2 bg-slate-900 hover:bg-black text-white text-xs font-black uppercase tracking-widest px-5 py-3 rounded-xl transition-all shadow-sm active:scale-95"
                                    >
                                        <ServerIcon className="h-4 w-4 text-sky-400" />
                                        Buka Firebase Rules Editor
                                    </a>
                                </div>
                            </div>

                            <div className="space-y-2 mt-4">
                                <div className="flex justify-between items-center px-1">
                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Salin Aturan Baru Ini:</span>
                                    <button 
                                        type="button"
                                        onClick={() => {
                                            const rulesCode = `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    match /gas_entries/{entryId} {\n      allow read, write, delete: if true;\n    }\n    match /limited_niks/{nikId} {\n      allow read, write, delete: if true;\n    }\n    match /db_niks/{nikId} {\n      allow read, write, delete: if true;\n    }\n  }\n}`;
                                            navigator.clipboard.writeText(rulesCode);
                                            showToast("Aturan keamanan berhasil disalin!", "success");
                                        }}
                                        className="text-xs font-black text-sky-600 hover:text-sky-700 uppercase tracking-wider"
                                    >
                                        Salin Aturan
                                    </button>
                                </div>
                                <pre className="bg-slate-900 text-slate-100 p-4 rounded-2xl text-xs font-mono overflow-x-auto shadow-inner leading-normal">
{`rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Aturan untuk entri harian
    match /gas_entries/{entryId} {
      allow read, write, delete: if true;
    }
    
    // Aturan untuk daftar NIK limit harian
    match /limited_niks/{nikId} {
      allow read, write, delete: if true;
    }
    
    // Aturan untuk database master NIK baru
    match /db_niks/{nikId} {
      allow read, write, delete: if true;
    }
  }
}`}
                                </pre>
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'input' && (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
                        <div className="lg:col-span-2 flex flex-col gap-6">
                            <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex flex-col gap-3 shadow-sm">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
                                    <div className="flex items-center gap-2">
                                        <ClockIcon className="h-4 w-4 text-sky-600 shrink-0" />
                                        <span>Periode Input Mingguan:</span>
                                        <span className="text-slate-900 font-black">
                                            {getWeeklyDateRange(new Date(), resetDayIndex).startOfWeek.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} — {getWeeklyDateRange(new Date(), resetDayIndex).endOfWeek.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                                        </span>
                                    </div>
                                    <button 
                                        type="button"
                                        onClick={() => setActiveTab('settings')}
                                        className="text-sky-600 hover:text-sky-700 font-black uppercase tracking-wider text-[11px] transition-colors"
                                    >
                                        Ubah Hari Reset →
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                                    <div className="bg-sky-50/80 border border-sky-100 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0"></div>
                                            <span className="text-xs font-bold text-slate-700">Data Utama:</span>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <span className="text-xs font-black text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-lg">
                                                {usedUtamaCount} / {totalUtama}
                                            </span>
                                            <span className="text-[10px] font-extrabold text-rose-600 mt-0.5">
                                                Limit: {limitedUtamaCount} NIK
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-amber-50/80 border border-amber-100 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0"></div>
                                            <span className="text-xs font-bold text-slate-700">Data Cadangan:</span>
                                        </div>
                                        <div className="flex flex-col items-end">
                                            <span className="text-xs font-black text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-lg">
                                                {usedCadanganCount} / {totalCadangan}
                                            </span>
                                            <span className="text-[10px] font-extrabold text-rose-600 mt-0.5">
                                                Limit: {limitedCadanganCount} NIK
                                            </span>
                                        </div>
                                    </div>

                                    <div className="bg-rose-50/80 border border-rose-100 rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></div>
                                            <div className="flex flex-col">
                                                <span className="text-xs font-bold text-slate-700">Total Limit:</span>
                                                <span className="text-[10px] text-rose-600 font-bold">Tersekat 1 Bulan</span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-black text-rose-700 bg-rose-100 px-2.5 py-1 rounded-lg">
                                            {limitedNiks.length} NIK
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <DisplayBox 
                                data={currentDataItem}
                                onCopy={handleCopyAndNext}
                                onSkip={handleSkip}
                                onLimitPrevious={handleLimitPreviousAndCopy}
                                lastCopiedItem={lastCopiedItem}
                                isLimitingPrevious={isLimitingPrevious}
                                target={numericTarget}
                                progress={weeklyHistory.length}
                                isLoading={isLoading}
                            />
                            <LimitedPanel 
                                limitedNiks={limitedNiks} 
                                onDelete={handleDeleteFromLimited} 
                            />
                        </div>
                        <div className="flex flex-col gap-6">
                            <div className="card p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="bg-sky-100 p-1.5 rounded-lg">
                                        <ChartBarIcon className="h-5 w-5 text-sky-600" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-black text-slate-800 tracking-tight">Target Mingguan</h3>
                                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Dicicil & berlanjut selama 1 minggu</p>
                                    </div>
                                </div>
                                <div className="relative">
                                    <input
                                        id="target"
                                        type="number"
                                        value={target}
                                        onChange={(e) => setTarget(e.target.value)}
                                        placeholder="Contoh: 80"
                                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all font-bold text-slate-700"
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400 uppercase tracking-widest pointer-events-none">
                                        NIK
                                    </div>
                                </div>
                            </div>

                            <div className="card p-5 flex flex-col">
                                <div className="flex items-center justify-between mb-5">
                                    <div className="flex items-center gap-2">
                                        <div className="bg-slate-100 p-1.5 rounded-lg">
                                            <ClockIcon className="h-5 w-5 text-slate-600" />
                                        </div>
                                        <h3 className="text-lg font-black text-slate-800 tracking-tight">Riwayat Salin</h3>
                                    </div>
                                </div>
                                <div className="mb-5">
                                    <label htmlFor="history-date" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 ml-1">
                                        Filter Tanggal
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="history-date"
                                            type="date"
                                            value={formatDateForInput(selectedDate)}
                                            onChange={(e) => {
                                                const dateValue = e.target.value;
                                                if (dateValue) {
                                                    const [year, month, day] = dateValue.split('-').map(Number);
                                                    setSelectedDate(new Date(year, month - 1, day));
                                                }
                                            }}
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all text-sm font-bold text-slate-700"
                                        />
                                    </div>
                                </div>
                                <HistoryPanel 
                                    history={history} 
                                    onDelete={handleDeleteFromHistory} 
                                    onFail={handleMarkHistoryItemAsFailed}
                                />
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'manual' && (
                    <div className="card p-6 lg:p-8 animate-fadeIn">
                        <ManualInputPanel 
                            dbNiks={dbNiks}
                            onSuccess={() => {
                                showToast("Data manual berhasil disimpan!", "success");
                                initializeAppData();
                                fetchHistoryForDate(new Date());
                            }}
                        />
                    </div>
                )}

                {activeTab === 'rekap' && (
                    <div className="card p-6 lg:p-8 animate-fadeIn space-y-8">
                        <TrackerPanel 
                            onDecrement={handleDecrementEntry}
                            onResetEntries={handleResetAllEntries}
                            onResetLimited={handleResetLimitedNiks}
                        />
                    </div>
                )}

                {activeTab === 'ai' && (
                    <div className="animate-fadeIn">
                        <AIPanel 
                            history={history}
                            limitedNiks={limitedNiks}
                            selectedDate={selectedDate}
                            dbNiks={dbNiks}
                        />
                    </div>
                )}

                {activeTab === 'database' && (
                    <div className="card p-6 lg:p-8 animate-fadeIn">
                        <DatabaseManagerPanel 
                            dbNiks={dbNiks}
                            onAddNik={handleAddDbNik}
                            onDeleteNik={handleDeleteDbNik}
                        />
                    </div>
                )}

                {activeTab === 'settings' && (
                    <div className="card p-6 lg:p-8 animate-fadeIn">
                        <SettingsPanel 
                            resetDayIndex={resetDayIndex}
                            onChangeResetDayIndex={(newDayIndex) => {
                                setResetDayIndex(newDayIndex);
                                showToast("Hari reset mingguan diperbarui!", "success");
                            }}
                            onRefreshPool={() => {
                                initializeAppData();
                                showToast("Siklus minggu ini berhasil disegarkan!", "info");
                            }}
                            currentWeekRange={getWeeklyDateRange(new Date(), resetDayIndex)}
                        />
                    </div>
                )}
            </main>
            <Footer />
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        </div>
    );
};

export default App;
