import React from 'react';
import { motion } from 'motion/react';

interface BeverageVisualizerProps {
    order: any;
}

export function BeverageVisualizer({ order }: BeverageVisualizerProps) {
    if (!order) return null;

    // Default values
    const size = order.size || 'medium';
    const hasWhippedCream = order.toppings?.includes('whipped cream') || order.description?.toLowerCase().includes('whipped cream');
    const flavor = order.flavor || 'coffee';

    // Size mapping
    const sizeMap: Record<string, number> = {
        small: 120,
        medium: 160,
        large: 200,
    };

    const height = sizeMap[size.toLowerCase()] || 160;

    return (
        <div className="flex flex-col items-center justify-center p-4">
            <div className="relative flex items-end justify-center">
                {/* Cup with tapered shape */}
                <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: height }}
                    className="relative w-32 bg-amber-100 border-4 border-amber-900/20 overflow-hidden shadow-xl backdrop-blur-sm"
                    style={{
                        height,
                        clipPath: 'polygon(15% 0%, 85% 0%, 100% 100%, 0% 100%)', // Tapered cup shape
                        borderRadius: '0 0 20px 20px'
                    }}
                >
                    {/* Liquid */}
                    <motion.div
                        initial={{ height: '0%' }}
                        animate={{ height: '85%' }}
                        transition={{ delay: 0.5, duration: 1.5 }}
                        className="absolute bottom-0 w-full bg-gradient-to-t from-amber-900 to-amber-700 opacity-90"
                    />

                    {/* Logo/Sleeve */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full border-2 border-green-700/50 flex items-center justify-center opacity-50">
                        <div className="w-12 h-12 rounded-full bg-green-700/20" />
                    </div>
                </motion.div>

                {/* Cup Handle */}
                <motion.svg
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="absolute"
                    style={{
                        right: '-32px',
                        top: `${height * 0.3}px`,
                        width: '50px',
                        height: `${height * 0.5}px`
                    }}
                    viewBox="0 0 50 100"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    {/* Handle outer curve */}
                    <path
                        d="M 5 20 Q 35 20, 35 50 Q 35 80, 5 80"
                        stroke="#78350f"
                        strokeWidth="5"
                        fill="transparent"
                        opacity="0.6"
                    />
                    {/* Handle inner curve for depth */}
                    <path
                        d="M 8 25 Q 30 25, 30 50 Q 30 75, 8 75"
                        stroke="#d97706"
                        strokeWidth="3"
                        fill="transparent"
                        opacity="0.4"
                    />
                </motion.svg>

                {/* Whipped Cream */}
                {hasWhippedCream && (
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 1.8 }}
                        className="absolute -top-8 w-36 h-16"
                    >
                        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-12 bg-white rounded-full blur-sm shadow-inner" />
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-20 h-12 bg-white rounded-full blur-sm shadow-inner" />
                        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-12 h-10 bg-white rounded-full blur-sm shadow-inner" />
                    </motion.div>
                )}

                {/* Steam */}
                <motion.div
                    animate={{ y: [-5, -15, -5], opacity: [0, 0.5, 0] }}
                    transition={{ duration: 3, repeat: Infinity }}
                    className="absolute -top-20 left-1/2 -translate-x-1/2 w-8 h-20 bg-gradient-to-t from-white/20 to-transparent blur-xl"
                />
            </div>

            <div className="mt-4 text-center">
                <p className="text-lg font-bold text-amber-900 capitalize">{size} {flavor}</p>
                {hasWhippedCream && <p className="text-sm text-amber-700">+ Whipped Cream</p>}
            </div>
        </div>
    );
}
