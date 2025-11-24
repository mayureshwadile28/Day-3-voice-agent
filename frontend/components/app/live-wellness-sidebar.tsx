import React from 'react';
import { motion } from 'motion/react';
import { Activity, Heart, Brain, Thermometer, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LiveWellnessSidebarProps {
    open: boolean;
    data: {
        mood?: string;
        objectives?: string[];
        summary?: string;
    };
    onClose: () => void;
}

export function LiveWellnessSidebar({ open, data, onClose }: LiveWellnessSidebarProps) {
    return (
        <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: open ? '0%' : '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed left-0 top-0 z-50 h-full w-80 bg-white/90 backdrop-blur-xl border-r border-slate-200 shadow-2xl flex flex-col"
        >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2 text-teal-600">
                    <Activity className="w-5 h-5 animate-pulse" />
                    <span className="font-bold tracking-tight">Live Vitals</span>
                </div>
                <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-full text-slate-400">
                    <X className="w-4 h-4" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Heart Rate Section */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-slate-500 text-sm font-medium uppercase tracking-wider">
                        <Heart className="w-4 h-4 text-rose-500" /> Heart Rate
                    </div>
                    <div className="flex items-baseline gap-2">
                        <span className="text-4xl font-bold text-slate-800">72</span>
                        <span className="text-sm text-slate-400">BPM</span>
                    </div>
                </div>

                {/* Mood Section */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-slate-500 text-sm font-medium uppercase tracking-wider">
                        <Brain className="w-4 h-4 text-indigo-500" /> Cognitive State
                    </div>
                    <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
                        <p className="text-lg font-semibold text-indigo-900 capitalize">
                            {data.mood || "Calibrating..."}
                        </p>
                    </div>
                </div>

                {/* Objectives */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2 text-slate-500 text-sm font-medium uppercase tracking-wider">
                        <Thermometer className="w-4 h-4 text-amber-500" /> Detected Signals
                    </div>
                    <div className="space-y-2">
                        {data.objectives && data.objectives.length > 0 ? (
                            data.objectives.map((obj, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    className="flex items-start gap-3 p-3 bg-white rounded-lg border border-slate-100 shadow-sm"
                                >
                                    <div className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2" />
                                    <span className="text-sm text-slate-600">{obj}</span>
                                </motion.div>
                            ))
                        ) : (
                            <p className="text-sm text-slate-400 italic">Listening for symptoms...</p>
                        )}
                    </div>
                </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50/50 text-center">
                <p className="text-[10px] text-slate-400 font-mono">
                    LIVE SESSION ACTIVE
                </p>
            </div>
        </motion.div>
    );
}
