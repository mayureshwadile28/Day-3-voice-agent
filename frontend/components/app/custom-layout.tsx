import React, { useMemo, useState, useEffect } from 'react';
import { Track } from 'livekit-client';
import { AnimatePresence, motion } from 'motion/react';
import {
    BarVisualizer,
    type TrackReference,
    VideoTrack,
    useLocalParticipant,
    useTracks,
    useVoiceAssistant,
} from '@livekit/components-react';
import { cn } from '@/lib/utils';
import { Activity, Check } from 'lucide-react';

export function useLocalTrackRef(source: Track.Source) {
    const { localParticipant } = useLocalParticipant();
    const publication = localParticipant.getTrackPublication(source);
    const trackRef = useMemo<TrackReference | undefined>(
        () => (publication ? { source, participant: localParticipant, publication } : undefined),
        [source, publication, localParticipant]
    );
    return trackRef;
}

export function CustomLayout() {
    const {
        state: agentState,
        audioTrack: agentAudioTrack,
        videoTrack: agentVideoTrack,
    } = useVoiceAssistant();
    const [screenShareTrack] = useTracks([Track.Source.ScreenShare]);
    const cameraTrack: TrackReference | undefined = useLocalTrackRef(Track.Source.Camera);
    const { localParticipant } = useLocalParticipant();

    const isCameraEnabled = cameraTrack && !cameraTrack.publication.isMuted;
    const isScreenShareEnabled = screenShareTrack && !screenShareTrack.publication.isMuted;
    const isAvatar = agentVideoTrack !== undefined;

    // --- State Management ---
    const [showSaveBubble, setShowSaveBubble] = useState(false);
    const [userName, setUserName] = useState<string>('User');

    return (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-50 text-slate-800 overflow-hidden font-sans selection:bg-teal-100">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white via-slate-50 to-slate-100 -z-20" />

            {/* Save Bubble Animation */}
            <AnimatePresence>
                {showSaveBubble && (
                    <motion.div
                        initial={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                        animate={{
                            opacity: [1, 1, 0],
                            scale: [1, 0.8, 0.3],
                            x: ['0vw', '20vw', '42vw'],
                            y: ['0vh', '20vh', '40vh']
                        }}
                        transition={{ duration: 1.5, ease: "easeInOut", times: [0, 0.7, 1] }}
                        className="fixed top-1/2 right-96 z-[100] px-8 py-4 bg-gradient-to-r from-teal-500 to-emerald-500 text-white rounded-2xl shadow-2xl flex items-center justify-center gap-3"
                    >
                        <Check className="w-6 h-6" />
                        <div className="flex flex-col">
                            <span className="font-bold text-lg">{userName}'s Session</span>
                            <span className="text-xs opacity-90">Saved to History</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Main Content */}
            <motion.div
                layout
                className="relative flex flex-col items-center gap-10"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8 }}
            >
                {/* Brand Header */}
                <div className="flex flex-col items-center gap-2 mb-4">
                    <div className="flex items-center gap-3 bg-white/80 px-6 py-2 rounded-full border border-teal-100 backdrop-blur-sm shadow-sm">
                        <Activity className="w-6 h-6 text-teal-500" />
                        <span className="text-2xl font-bold tracking-tight text-slate-800">
                            Vitality<span className="text-teal-600">AI</span>
                        </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 tracking-[0.2em] uppercase flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                        Secure Connection Active
                    </span>
                </div>

                {/* Agent Visualizer - Health Monitor Style */}
                <div className="relative group">
                    <div className="absolute -inset-8 bg-teal-100 rounded-full blur-3xl opacity-40 group-hover:opacity-60 transition-opacity duration-700 animate-pulse" />

                    {/* Main Console */}
                    <div className="relative h-80 w-80 rounded-3xl bg-gradient-to-br from-white via-slate-50 to-teal-50 border-2 border-teal-100 shadow-2xl flex flex-col items-center justify-center overflow-hidden p-6">
                        {/* Pulse Wave Background */}
                        <div className="absolute inset-0 opacity-10">
                            <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none">
                                <motion.path
                                    d="M0,150 Q50,100 100,150 T200,150 T300,150 T400,150"
                                    fill="none"
                                    stroke="#14b8a6"
                                    strokeWidth="2"
                                    initial={{ pathLength: 0 }}
                                    animate={{ pathLength: 1 }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                />
                            </svg>
                        </div>

                        {/* Center Heartbeat Icon */}
                        <motion.div
                            animate={{
                                scale: agentState === 'speaking' ? [1, 1.1, 1] : 1
                            }}
                            transition={{
                                duration: 0.8,
                                repeat: agentState === 'speaking' ? Infinity : 0
                            }}
                            className="relative z-10 mb-4"
                        >
                            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-teal-400 to-emerald-500 flex items-center justify-center shadow-lg">
                                <Activity className="w-10 h-10 text-white" />
                            </div>
                        </motion.div>

                        {/* Audio Visualizer - Waveform Style */}
                        {!isAvatar && (
                            <div className="relative w-full h-24 flex items-center justify-center">
                                <BarVisualizer
                                    barCount={32}
                                    state={agentState}
                                    options={{ minHeight: 4, maxHeight: 70 }}
                                    trackRef={agentAudioTrack}
                                    className="flex h-full w-full items-center justify-center gap-1"
                                >
                                    <span className="w-1 bg-gradient-to-t from-teal-300 to-teal-500 rounded-full shadow-sm transition-all duration-100 ease-out data-[lk-highlighted=true]:from-teal-500 data-[lk-highlighted=true]:to-emerald-600 data-[lk-highlighted=true]:h-20 data-[lk-muted=true]:h-1 data-[lk-muted=true]:bg-slate-200" />
                                </BarVisualizer>
                            </div>
                        )}

                        {isAvatar && (
                            <VideoTrack
                                trackRef={agentVideoTrack}
                                className="absolute inset-0 w-full h-full object-cover rounded-3xl"
                            />
                        )}

                        {/* Vital Signs Overlay (when speaking) */}
                        {agentState === 'speaking' && (
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute bottom-4 left-4 right-4 flex justify-between text-xs font-mono text-teal-600"
                            >
                                <div className="flex items-center gap-1">
                                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                                    <span>ACTIVE</span>
                                </div>
                                <div>
                                    <span className="opacity-60">BPM: </span>
                                    <span className="font-bold">72</span>
                                </div>
                            </motion.div>
                        )}
                    </div>

                    {/* Status Badge */}
                    <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3">
                        <div className="bg-white/95 backdrop-blur-md px-6 py-3 rounded-full border-2 border-slate-100 shadow-xl flex items-center gap-3">
                            <motion.div
                                animate={{
                                    scale: agentState === 'speaking' ? [1, 1.2, 1] : 1
                                }}
                                transition={{ duration: 1, repeat: Infinity }}
                                className={cn(
                                    "w-3 h-3 rounded-full shadow-md",
                                    agentState === 'speaking' ? "bg-teal-500" : "bg-slate-300"
                                )}
                            />
                            <span className="text-sm font-bold text-slate-700 uppercase tracking-wider">
                                {agentState === 'speaking' ? 'Analyzing' : 'Listening'}
                            </span>
                        </div>
                    </div>
                </div>

                {/* User Camera */}
                <AnimatePresence>
                    {(isCameraEnabled || isScreenShareEnabled) && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8, x: 50 }}
                            animate={{ opacity: 1, scale: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.8, x: 50 }}
                            className="absolute -right-48 top-10 h-40 w-40 rounded-2xl overflow-hidden border-4 border-white shadow-xl bg-slate-100"
                        >
                            <VideoTrack
                                trackRef={cameraTrack || screenShareTrack}
                                className="h-full w-full object-cover"
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>


        </div>
    );
}
