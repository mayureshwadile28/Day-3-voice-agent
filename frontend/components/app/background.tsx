'use client';

export function Background() {
    return (
        <div className="fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-purple-50 via-lavender-50 to-indigo-50">
            {/* Static gradient blobs - no animations to prevent performance issues */}
            <div className="absolute -top-[20%] -left-[10%] h-[900px] w-[900px] rounded-full bg-gradient-to-br from-purple-300/30 to-violet-400/20 blur-[100px]" />
            <div className="absolute top-[10%] -right-[10%] h-[800px] w-[800px] rounded-full bg-gradient-to-bl from-indigo-300/30 to-purple-400/20 blur-[90px]" />
            <div className="absolute -bottom-[30%] left-[20%] h-[1000px] w-[1000px] rounded-full bg-gradient-to-t from-purple-200/40 to-violet-200/30 blur-[110px]" />

            {/* Subtle texture overlay */}
            <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.03] bg-[length:40px_40px]" />
        </div>
    );
}
