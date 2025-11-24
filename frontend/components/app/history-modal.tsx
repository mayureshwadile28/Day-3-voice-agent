import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, ChevronRight, FileText, User, Target, Brain } from 'lucide-react';
import { loadWellnessHistory, formatHistoryDate, type WellnessHistoryEntry } from '@/lib/wellness-history';

interface HistoryModalProps {
    open: boolean;
    onClose: () => void;
}

export function HistoryModal({ open, onClose }: HistoryModalProps) {
    const [history, setHistory] = useState<WellnessHistoryEntry[]>([]);
    const [selectedEntry, setSelectedEntry] = useState<WellnessHistoryEntry | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (open) {
            setLoading(true);
            loadWellnessHistory().then(data => {
                setHistory(data);
                setLoading(false);
            });
        }
    }, [open]);

    return (
        <AnimatePresence>
            {open && (
                <>
                    {/* Backdrop */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm"
                    />

                    {/* Modal Content */}
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 20 }}
                        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[80vh] flex flex-col"
                    >
                        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-teal-50 to-emerald-50">
                            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                                <div className="p-2 bg-teal-500 rounded-xl">
                                    <Calendar className="w-6 h-6 text-white" />
                                </div>
                                Wellness History
                            </h2>
                            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-colors">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6">
                            {loading ? (
                                <div className="text-center py-12">
                                    <div className="animate-spin w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full mx-auto mb-4"></div>
                                    <p className="text-slate-400">Loading history...</p>
                                </div>
                            ) : history && history.length > 0 ? (
                                <div className="space-y-4">
                                    {history.map((session, i) => (
                                        <motion.div
                                            key={i}
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: i * 0.05 }}
                                            onClick={() => setSelectedEntry(selectedEntry?.timestamp === session.timestamp ? null : session)}
                                            className="p-5 rounded-xl border-2 border-slate-100 hover:border-teal-200 hover:bg-teal-50/30 transition-all cursor-pointer group"
                                        >
                                            <div className="flex items-center justify-between mb-3">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center text-white shadow-lg">
                                                        <User className="w-6 h-6" />
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-lg text-slate-800">
                                                            {session.userName || "User"}'s Session
                                                        </p>
                                                        <p className="text-sm text-slate-500">
                                                            {formatHistoryDate(session.timestamp)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <ChevronRight className={`w-5 h-5 text-slate-300 group-hover:text-teal-500 transition-all ${selectedEntry?.timestamp === session.timestamp ? 'rotate-90' : ''}`} />
                                            </div>

                                            {/* Quick View */}
                                            <div className="flex items-center gap-4 text-sm">
                                                <div className="flex items-center gap-2 px-3 py-1 bg-indigo-50 rounded-full">
                                                    <Brain className="w-4 h-4 text-indigo-500" />
                                                    <span className="text-indigo-700 font-medium">{session.mood}</span>
                                                </div>
                                                <div className="flex items-center gap-2 px-3 py-1 bg-amber-50 rounded-full">
                                                    <Target className="w-4 h-4 text-amber-500" />
                                                    <span className="text-amber-700 font-medium">{session.objectives.length} objectives</span>
                                                </div>
                                            </div>

                                            {/* Expanded Details */}
                                            <AnimatePresence>
                                                {selectedEntry?.timestamp === session.timestamp && (
                                                    <motion.div
                                                        initial={{ height: 0, opacity: 0 }}
                                                        animate={{ height: 'auto', opacity: 1 }}
                                                        exit={{ height: 0, opacity: 0 }}
                                                        className="mt-4 pt-4 border-t border-slate-100 space-y-3 overflow-hidden"
                                                    >
                                                        <div>
                                                            <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                                                <Target className="w-4 h-4 text-amber-500" />
                                                                Objectives
                                                            </h4>
                                                            <ul className="space-y-1 ml-6">
                                                                {session.objectives.map((obj, idx) => (
                                                                    <li key={idx} className="text-sm text-slate-600 list-disc">
                                                                        {obj}
                                                                    </li>
                                                                ))}
                                                            </ul>
                                                        </div>
                                                        <div>
                                                            <h4 className="text-sm font-bold text-slate-700 mb-2 flex items-center gap-2">
                                                                <FileText className="w-4 h-4 text-teal-500" />
                                                                Summary
                                                            </h4>
                                                            <p className="text-sm text-slate-600 leading-relaxed ml-6">
                                                                {session.summary}
                                                            </p>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12 text-slate-400">
                                    <FileText className="w-16 h-16 mx-auto mb-4 opacity-20" />
                                    <p className="text-lg font-medium">No history records found.</p>
                                    <p className="text-sm mt-2">Start a wellness assessment to create your first entry.</p>
                                </div>
                            )}
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
