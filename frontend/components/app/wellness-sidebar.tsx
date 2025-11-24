
import React from 'react';
import { motion } from 'motion/react';
import { X, Activity, CheckCircle2, User, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WellnessStatus {
    mood?: string;
    objectives?: string[];
    summary?: string;
    name?: string;
}

interface WellnessSidebarProps {
    status: WellnessStatus;
    open: boolean;
    onClose: () => void;
}

export function WellnessSidebar({ status, open, onClose }: WellnessSidebarProps) {
    // Determine mood color/emoji
    const getMoodVisuals = (mood?: string) => {
        if (!mood) return { color: 'text-slate-400', emoji: '😐', bg: 'bg-slate-800/50', border: 'border-slate-700' };
        const m = mood.toLowerCase();
        if (m.includes('happy') || m.includes('good') || m.includes('great')) return { color: 'text-emerald-400', emoji: '😄', bg: 'bg-emerald-900/20', border: 'border-emerald-500/30' };
        if (m.includes('sad') || m.includes('bad') || m.includes('down')) return { color: 'text-blue-400', emoji: '😔', bg: 'bg-blue-900/20', border: 'border-blue-500/30' };
        if (m.includes('tired') || m.includes('exhausted')) return { color: 'text-purple-400', emoji: '😴', bg: 'bg-purple-900/20', border: 'border-purple-500/30' };
        if (m.includes('stressed') || m.includes('anxious')) return { color: 'text-amber-400', emoji: '😰', bg: 'bg-amber-900/20', border: 'border-amber-500/30' };
        return { color: 'text-cyan-400', emoji: '🤔', bg: 'bg-cyan-900/20', border: 'border-cyan-500/30' };
    };

    const moodVis = getMoodVisuals(status.mood);

    return (
        <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: open ? '0%' : '-100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed left-0 top-0 z-50 h-full w-full max-w-md bg-black/90 backdrop-blur-xl border-r border-cyan-500/30 shadow-[0_0_50px_-10px_rgba(6,182,212,0.3)] md:w-[400px] text-cyan-50"
        >
            <div className="relative z-10 h-full flex flex-col p-6">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xl font-bold text-cyan-400 flex items-center gap-2 tracking-widest">
                        <Activity className="w-5 h-5 animate-pulse" />
                        AURA<span className="font-light text-cyan-100/50">MONITOR</span>
                    </h2>
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 hover:bg-cyan-900/30 text-cyan-400 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* User Profile Section */}
                <div className="mb-8 p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-black border border-cyan-500/20 shadow-lg relative overflow-hidden group">
                    <div className="absolute inset-0 bg-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 rounded-full bg-cyan-900/20 flex items-center justify-center border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.2)]">
                            <User className="w-6 h-6 text-cyan-400" />
                        </div>
                        <div>
                            <p className="text-[10px] text-cyan-500/60 uppercase tracking-widest font-semibold">Subject Identity</p>
                            <p className="text-lg font-bold text-white tracking-wide">{status.name || "SCANNING..."}</p>
                        </div>
                    </div>
                </div>

                {/* Mood Visualizer */}
                <div className="flex-1 flex flex-col items-center justify-start gap-6">
                    <div className={cn(
                        "w-48 h-48 rounded-full flex items-center justify-center text-7xl shadow-[0_0_30px_rgba(0,0,0,0.5)] transition-all duration-500 border-4 relative",
                        moodVis.bg,
                        moodVis.border
                    )}>
                        {/* Rotating ring around emoji */}
                        <div className={cn("absolute inset-0 rounded-full border border-dashed opacity-30 animate-[spin_10s_linear_infinite]", moodVis.border)} />
                        <span className="drop-shadow-2xl filter relative z-10 scale-110">{moodVis.emoji}</span>
                    </div>

                    <div className="text-center space-y-2">
                        <p className="text-xs text-cyan-500/60 uppercase tracking-widest font-semibold">Biometric State</p>
                        <p className={cn("text-3xl font-black capitalize transition-colors duration-300 tracking-tight", moodVis.color)}>
                            {status.mood || "ANALYZING..."}
                        </p>
                    </div>
                </div>

                {/* Objectives List */}
                <div className="mt-auto bg-slate-900/50 rounded-2xl p-5 border border-cyan-500/20 backdrop-blur-sm">
                    <h3 className="text-xs font-bold text-cyan-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4" />
                        Active Directives
                    </h3>

                    <div className="space-y-3">
                        {status.objectives && status.objectives.length > 0 ? (
                            status.objectives.map((obj, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: i * 0.1 }}
                                    className="flex items-start gap-3 p-3 rounded-xl bg-black/40 border border-cyan-500/10 hover:border-cyan-500/30 transition-all group"
                                >
                                    <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-2 group-hover:shadow-[0_0_8px_rgba(6,182,212,0.8)] transition-shadow" />
                                    <span className="text-sm text-cyan-100/80 font-medium">{obj}</span>
                                </motion.div>
                            ))
                        ) : (
                            <p className="text-sm text-cyan-500/40 italic pl-2 flex items-center gap-2">
                                <Sparkles className="w-3 h-3" />
                                Awaiting data stream...
                            </p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-6 text-center">
                    <p className="text-[10px] text-cyan-900/60 font-mono uppercase tracking-[0.2em]">
                        System v3.0 // Secure Connection
                    </p>
                </div>
            </div>

            {/* Background Gradients */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -z-10 pointer-events-none" />
        </motion.div>
    );
}
