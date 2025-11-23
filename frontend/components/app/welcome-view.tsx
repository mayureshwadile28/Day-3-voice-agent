import { Background } from '@/components/app/background';
import { Button } from '@/components/livekit/button';
import { Coffee } from 'lucide-react';

interface WelcomeViewProps {
  startButtonText: string;
  onStartCall: () => void;
}

export const WelcomeView = ({
  startButtonText,
  onStartCall,
}: React.ComponentProps<'div'> & WelcomeViewProps) => {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden">
      <Background />
      <div className="flex flex-col items-center gap-8">
        {/* Logo */}
        <div className="relative">
          <div className="absolute -inset-4 bg-purple-500/20 blur-xl rounded-full" />
          <div className="relative bg-background border border-purple-500/30 p-8 rounded-3xl shadow-2xl">
            <Coffee className="w-20 h-20 text-purple-500" />
          </div>
        </div>

        {/* Brand Name */}
        <div className="text-center space-y-4">
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-purple-400 to-indigo-600">
            Carbucks
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl font-medium tracking-wide">
            Premium Drive-Through Experience
          </p>
        </div>

        {/* Start Button */}
        <Button
          variant="primary"
          size="lg"
          onClick={onStartCall}
          className="h-16 px-10 text-xl rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-[0_0_30px_-5px_rgba(147,51,234,0.6)] border-none transition-colors duration-200"
        >
          {startButtonText}
        </Button>
      </div>

      {/* Footer */}
      <div className="fixed bottom-8 text-xs text-muted-foreground/50 uppercase tracking-widest">
        Powered by LiveKit Agents
      </div>
    </div>
  );
};
