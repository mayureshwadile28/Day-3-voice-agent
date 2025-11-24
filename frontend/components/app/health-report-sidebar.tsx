import React from 'react';
import { motion } from 'motion/react';
import { FileText, Check, ArrowRight, Save, X } from 'lucide-react';

interface HealthReportSidebarProps {
    open: boolean;
    report: {
        summary?: string;
        recommendations?: string[];
        vitals?: Record<string, string>;
    };
    onSave: () => void;
    onClose: () => void;
}

export function HealthReportSidebar({ open, report, onSave, onClose }: HealthReportSidebarProps) {
    return (
        <motion.div
            initial={{ x: '100%' }}
            animate={{ x: open ? '0%' : '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="fixed right-0 top-0 z-50 h-full w-96 bg-white/95 backdrop-blur-xl border-l border-slate-200 shadow-2xl flex flex-col"
        >
            <div className="p-6 bg-teal-600 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    <span className="font-bold tracking-tight">Session Report</span>
                </div>
                <button onClick={onClose} className="p-1 hover:bg-teal-500 rounded-full text-teal-100">
                    <X className="w-4 h-4" />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
                {/* Summary */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                        Executive Summary
                    </h3>
                    <p className="text-slate-600 leading-relaxed text-sm">
                        {report.summary || "Generating report..."}
                    </p>
                </div>

                {/* Recommendations */}
                <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                        Key Recommendations
                    </h3>
                    <ul className="space-y-3">
                        {report.recommendations && report.recommendations.length > 0 ? (
                            report.recommendations.map((rec, i) => (
                                <li key={i} className="flex items-start gap-3 text-sm text-slate-600">
                                    <Check className="w-4 h-4 text-teal-500 mt-0.5 shrink-0" />
                                    <span>{rec}</span>
                                </li>
                            ))
                        ) : (
                            <li className="text-slate-400 italic text-sm">Analyzing conversation...</li>
                        )}
                    </ul>
                </div>

                {/* Vitals */}
                {report.vitals && (
                    <div className="space-y-3">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-2">
                            Recorded Metrics
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            {Object.entries(report.vitals).map(([key, value], i) => (
                                <div key={i} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                    <p className="text-xs text-slate-400 uppercase font-semibold mb-1">{key.replace('_', ' ')}</p>
                                    <p className="text-sm font-bold text-slate-800">{value}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Save Button */}
            <div className="p-6 border-t border-slate-100 bg-slate-50">
                <button
                    onClick={onSave}
                    className="w-full py-3 bg-slate-900 hover:bg-teal-600 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group"
                >
                    <Save className="w-4 h-4" />
                    <span>Save to History</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </button>
            </div>
        </motion.div>
    );
}
