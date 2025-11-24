import { Coffee } from 'lucide-react';

export function Header() {
    return (
        <div className="absolute top-0 left-0 w-full z-40 p-6 flex justify-center items-center pointer-events-none">
            <div className="bg-white/80 backdrop-blur-md px-6 py-3 rounded-full shadow-sm border border-green-100 flex items-center gap-3">
                <div className="bg-green-700 p-2 rounded-full text-white">
                    <Coffee className="w-5 h-5" />
                </div>
                <h1 className="text-xl font-bold text-green-900 tracking-tight">Wellness Companion</h1>
            </div>
        </div>
    );
}
