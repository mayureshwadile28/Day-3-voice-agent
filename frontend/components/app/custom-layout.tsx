import React, { useMemo } from 'react';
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
import { Coffee } from 'lucide-react';

const MotionContainer = motion.create('div');

export function useLocalTrackRef(source: Track.Source) {
    const { localParticipant } = useLocalParticipant();
    const publication = localParticipant.getTrackPublication(source);
    const trackRef = useMemo<TrackReference | undefined>(
        () => (publication ? { source, participant: localParticipant, publication } : undefined),
        [source, publication, localParticipant]
    );
    return trackRef;
}

interface CustomLayoutProps {
    chatOpen: boolean;
}

export function CustomLayout({ chatOpen }: CustomLayoutProps) {
    const {
        state: agentState,
        audioTrack: agentAudioTrack,
        videoTrack: agentVideoTrack,
    } = useVoiceAssistant();
    const [screenShareTrack] = useTracks([Track.Source.ScreenShare]);
    const cameraTrack: TrackReference | undefined = useLocalTrackRef(Track.Source.Camera);

    const isCameraEnabled = cameraTrack && !cameraTrack.publication.isMuted;
    const isScreenShareEnabled = screenShareTrack && !screenShareTrack.publication.isMuted;

    const isAvatar = agentVideoTrack !== undefined;

    return (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
            {/* Main Agent Container */}
            <motion.div
                layout
                className="relative flex flex-col items-center gap-6"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                {/* Brand Header */}
                <div className="flex items-center gap-3 mb-2">
                    <Coffee className="w-8 h-8 text-purple-500" />
                    <span className="text-3xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-indigo-600">
                        Carbucks
                    </span>
                </div>
                {/* Agent Visualizer Card */}
                <div className="relative group">
                    {/* Glow Effect */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-purple-400 to-indigo-600 rounded-full blur opacity-15 group-hover:opacity-30 transition-opacity duration-500" />

                    <div className="relative h-64 w-64 rounded-full bg-gradient-to-b from-purple-500/10 to-purple-500/5 backdrop-blur-2xl border border-purple-500/20 shadow-[0_0_50px_-10px_rgba(147,51,234,0.3)] flex items-center justify-center overflow-hidden">
                        {!isAvatar && (
                            <BarVisualizer
                                barCount={7}
                                state={agentState}
                                options={{ minHeight: 20, maxHeight: 60 }}
                                trackRef={agentAudioTrack}
                                className="flex h-full w-full items-center justify-center gap-2"
                            >
                                <span className="w-3 bg-purple-500 rounded-full transition-all duration-200 ease-in-out data-[lk-highlighted=true]:h-32 data-[lk-highlighted=true]:bg-indigo-600 data-[lk-muted=true]:h-4 data-[lk-muted=true]:bg-purple-200/50" />
                            </BarVisualizer>
                        )}

                        {isAvatar && (
                            <VideoTrack
                                trackRef={agentVideoTrack}
                                className="h-full w-full object-cover"
                            />
                        )}
                    </div>

                    {/* Status Badge */}
                    <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur px-4 py-1.5 rounded-full shadow-lg border border-purple-100 flex items-center gap-2">
                        <div className={cn(
                            "w-2 h-2 rounded-full animate-pulse",
                            agentState === 'speaking' ? "bg-purple-500" : "bg-violet-400"
                        )} />
                        <span className="text-xs font-medium text-purple-800 uppercase tracking-wider">
                            {agentState === 'speaking' ? 'Speaking' : 'Listening'}
                        </span>
                    </div>
                </div>

                {/* User Camera (Floating) */}
                <AnimatePresence>
                    {(isCameraEnabled || isScreenShareEnabled) && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute -right-32 top-0 h-32 w-32 rounded-2xl overflow-hidden border-4 border-white shadow-xl rotate-6"
                        >
                            <VideoTrack
                                trackRef={cameraTrack || screenShareTrack}
                                className="h-full w-full object-cover bg-zinc-100"
                            />
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
