'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import type { AppConfig } from '@/app-config';
import { ChatTranscript } from '@/components/app/chat-transcript';
import { PreConnectMessage } from '@/components/app/preconnect-message';
import { CustomLayout } from '@/components/app/custom-layout';
import { Receipt } from '@/components/app/receipt';
import { OrderEntrySidebar } from '@/components/app/order-entry-sidebar';
import { Background } from '@/components/app/background';
import { Header } from '@/components/app/header';
import {
  AgentControlBar,
  type ControlBarControls,
} from '@/components/livekit/agent-control-bar/agent-control-bar';
import { useChatMessages } from '@/hooks/useChatMessages';
import { useConnectionTimeout } from '@/hooks/useConnectionTimout';
import { useDebugMode } from '@/hooks/useDebug';
import { cn } from '@/lib/utils';
import { ScrollArea } from '../livekit/scroll-area/scroll-area';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';

const MotionBottom = motion.create('div');

const IN_DEVELOPMENT = process.env.NODE_ENV !== 'production';
const BOTTOM_VIEW_MOTION_PROPS = {
  variants: {
    visible: {
      opacity: 1,
      translateY: '0%',
    },
    hidden: {
      opacity: 0,
      translateY: '100%',
    },
  },
  initial: 'hidden',
  animate: 'visible',
  exit: 'hidden',
  transition: {
    duration: 0.2,
    ease: 'easeOut' as const,
  },
};

interface FadeProps {
  top?: boolean;
  bottom?: boolean;
  className?: string;
}

export function Fade({ top = false, bottom = false, className }: FadeProps) {
  return (
    <div
      className={cn(
        'pointer-events-none h-12 bg-gradient-to-b from-purple-50 to-transparent',
        top && 'bg-gradient-to-b',
        bottom && 'bg-gradient-to-t',
        className
      )}
    />
  );
}
interface SessionViewProps {
  appConfig: AppConfig;
}

export const SessionView = ({
  appConfig,
  ...props
}: React.ComponentProps<'section'> & SessionViewProps) => {
  useConnectionTimeout(200_000);
  useDebugMode({ enabled: IN_DEVELOPMENT });

  const room = useRoomContext();
  const messages = useChatMessages();
  const [chatOpen, setChatOpen] = useState(false);
  const [order, setOrder] = useState(null);
  const [orderInProgress, setOrderInProgress] = useState<any>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [showOrderEntry, setShowOrderEntry] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const controls: ControlBarControls = {
    leave: true,
    microphone: true,
    chat: appConfig.supportsChatInput,
    camera: appConfig.supportsVideoInput,
    screenShare: appConfig.supportsVideoInput,
  };

  useEffect(() => {
    const lastMessage = messages.at(-1);
    const lastMessageIsLocal = lastMessage?.from?.isLocal === true;

    if (scrollAreaRef.current && lastMessageIsLocal) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (!room) return;

    const handleDataPacket = (payload: Uint8Array, participant: any, kind: any) => {
      try {
        const str = new TextDecoder().decode(payload);
        const data = JSON.parse(str);
        if (data.type === 'ORDER_IN_PROGRESS') {
          setOrderInProgress(data.data);
          setShowOrderEntry(true);
          setShowReceipt(false);
        } else if (data.type === 'ORDER_CONFIRMED') {
          setOrder(data.data);
          setShowOrderEntry(false);
          setShowReceipt(true);
        }
      } catch (e) {
        console.error('Failed to parse data packet', e);
      }
    };

    room.on(RoomEvent.DataReceived, handleDataPacket);
    return () => {
      room.off(RoomEvent.DataReceived, handleDataPacket);
    };
  }, [room]);

  return (
    <section className="bg-transparent relative z-10 h-full w-full overflow-hidden" {...props}>
      <Background />
      <Header />

      {/* Chat Transcript */}
      <div
        className={cn(
          'fixed inset-0 grid grid-cols-1 grid-rows-1',
          !chatOpen && 'pointer-events-none'
        )}
      >
        <Fade top className="absolute inset-x-4 top-0 h-40" />
        <ScrollArea ref={scrollAreaRef} className="px-4 pt-40 pb-[150px] md:px-6 md:pb-[180px]">
          <ChatTranscript
            hidden={!chatOpen}
            messages={messages}
            className="mx-auto max-w-2xl space-y-3 transition-opacity duration-300 ease-out"
          />
        </ScrollArea>
      </div>

      {/* Custom Layout */}
      <CustomLayout chatOpen={chatOpen} />

      {/* Order Entry Sidebar (Left) */}
      <OrderEntrySidebar
        orderData={orderInProgress || {}}
        open={showOrderEntry}
        onClose={() => setShowOrderEntry(false)}
      />

      {/* Receipt Sidebar (Right) */}
      <Receipt
        order={order}
        open={showReceipt}
        onClose={() => setShowReceipt(false)}
      />

      {/* Bottom */}
      <MotionBottom
        {...BOTTOM_VIEW_MOTION_PROPS}
        className="fixed inset-x-3 bottom-0 z-50 md:inset-x-12"
      >
        {appConfig.isPreConnectBufferEnabled && (
          <PreConnectMessage messages={messages} className="pb-4" />
        )}
        <div className="relative mx-auto max-w-2xl pb-3 md:pb-12 bg-gradient-to-r from-purple-950/40 via-violet-950/40 to-indigo-950/40 backdrop-blur-xl rounded-t-3xl border-t border-purple-400/30 shadow-[0_-10px_40px_-15px_rgba(168,85,247,0.3)]">
          <AgentControlBar controls={controls} onChatOpenChange={setChatOpen} />
        </div>
      </MotionBottom>
    </section>
  );
};
