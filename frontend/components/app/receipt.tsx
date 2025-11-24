import { motion } from 'motion/react';
import { X, Coffee, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OrderDetails {
    drinkType: string;
    size: string;
    milk: string | null;
    extras: string[];
    name: string;
}

interface ReceiptProps {
    order: OrderDetails | null;
    open: boolean;
    onClose: () => void;
}

export function Receipt({ order, open, onClose }: ReceiptProps) {
    if (!order) return null;

    return (
        <motion.div
            initial={{ x: '100%' }}
            animate={{ x: open ? '0%' : '100%' }}
            transition={{ type: 'tween', duration: 0.3, ease: 'easeOut' }}
            className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-white/95 p-6 text-zinc-800 shadow-2xl backdrop-blur-xl border-l border-green-100 md:w-[400px]"
        >
            <div className="relative z-10 h-full flex flex-col">
                <div className="flex items-center justify-between mb-8">
                    <h2 className="text-2xl font-bold text-green-800 flex items-center gap-2">
                        <Coffee className="w-6 h-6 text-green-700" />
                        Wellness Log
                    </h2>
                    <button
                        onClick={onClose}
                        className="rounded-full p-2 hover:bg-green-50 text-green-800 transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="space-y-6 flex-1 overflow-y-auto">
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.2 }}
                        className="text-center border-b border-green-100 pb-6"
                    >
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle className="w-10 h-10 text-green-600" />
                        </div>
                        <h3 className="text-xl font-semibold text-green-900">Order Confirmed!</h3>
                        <p className="text-zinc-500 text-sm mt-1">Thank you, <span className="text-green-700 font-medium">{order.name}</span></p>
                    </motion.div>

                    <motion.div
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.2 }}
                        className="bg-green-50/50 rounded-xl p-5 space-y-4 border border-green-100"
                    >
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="font-medium text-lg text-green-900">{order.size} {order.drinkType}</p>
                                <p className="text-zinc-500 text-sm">{order.milk ? `with ${order.milk} Milk` : 'No Milk'}</p>
                            </div>
                            <span className="font-mono text-green-700 text-lg">$4.50</span>
                        </div>

                        {order.extras && order.extras.length > 0 && (
                            <div className="border-t border-green-200/50 pt-3">
                                <p className="text-xs text-zinc-400 uppercase tracking-wider mb-2">Extras</p>
                                <ul className="space-y-2">
                                    {order.extras.map((extra, i) => (
                                        <li key={i} className="text-sm text-zinc-600 flex justify-between items-center">
                                            <span className="flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
                                                {extra}
                                            </span>
                                            <span className="font-mono text-green-700">$0.50</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </motion.div>

                    <motion.div
                        initial={{ y: 10, opacity: 0 }}
                        animate={{ y: 0, opacity: 1 }}
                        transition={{ duration: 0.2 }}
                        className="border-t border-green-100 pt-4 space-y-2"
                    >
                        <div className="flex justify-between text-zinc-500">
                            <span>Subtotal</span>
                            <span className="font-mono">$5.00</span>
                        </div>
                        <div className="flex justify-between text-zinc-500">
                            <span>Tax</span>
                            <span className="font-mono">$0.40</span>
                        </div>
                        <div className="flex justify-between text-xl font-bold text-green-900 pt-4 border-t border-green-100 mt-2">
                            <span>Total</span>
                            <span className="font-mono text-green-700">$5.40</span>
                        </div>
                    </motion.div>
                </div>

                <div className="mt-auto pt-6 text-center">
                    <div className="w-full h-1 bg-gradient-to-r from-transparent via-green-200 to-transparent mb-4" />
                    <p className="text-xs text-zinc-400 font-mono">Order # {Math.floor(Math.random() * 10000)}</p>
                    <p className="text-xs text-zinc-400 mt-1">Powered by LiveKit Agent</p>
                </div>
            </div>
        </motion.div>
    );
}
