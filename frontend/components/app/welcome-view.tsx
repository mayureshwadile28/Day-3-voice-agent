import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Activity, Heart, ShieldCheck, ChevronRight, Stethoscope } from 'lucide-react';

export function WelcomeView({ onConnect }: { onConnect: () => void }) {

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-white to-teal-50 text-slate-800 font-sans selection:bg-teal-100">
      {/* Background Elements */}
      <div className="absolute inset-0 z-0 opacity-40">
        <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-teal-100/50 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-100/50 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-[0.03] bg-[length:40px_40px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center space-y-12 p-8 max-w-4xl w-full">
        {/* Logo Container */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="relative"
        >
          <div className="absolute -inset-4 bg-teal-200/30 rounded-full blur-xl" />
          <div className="relative bg-white p-6 rounded-3xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.08)] border border-teal-50 flex items-center justify-center">
            <div className="bg-gradient-to-br from-teal-500 to-emerald-500 p-4 rounded-2xl text-white shadow-lg">
              <Activity className="w-12 h-12" />
            </div>
          </div>

          {/* Floating Icons */}
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -right-12 top-0 bg-white p-3 rounded-2xl shadow-md border border-slate-100 text-rose-500"
          >
            <Heart className="w-6 h-6 fill-rose-500" />
          </motion.div>
          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 1 }}
            className="absolute -left-12 bottom-0 bg-white p-3 rounded-2xl shadow-md border border-slate-100 text-blue-500"
          >
            <ShieldCheck className="w-6 h-6" />
          </motion.div>
        </motion.div>

        {/* Brand Identity */}
        <div className="text-center space-y-6">
          <motion.h1
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-5xl md:text-7xl font-bold tracking-tight text-slate-900"
          >
            Vitality<span className="text-teal-600">AI</span>
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-lg md:text-xl text-slate-500 max-w-lg mx-auto leading-relaxed"
          >
            Your professional, AI-powered health companion.
            <br className="hidden md:block" />
            Real-time monitoring, intelligent analysis, and secure reporting.
          </motion.p>
        </div>

        {/* Interactive Button */}
        <motion.button
          onClick={(e) => {
            e.stopPropagation();
            onConnect();
          }}
          whileHover={{ scale: 1.02, translateY: -2 }}
          whileTap={{ scale: 0.98 }}
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="group relative px-8 py-4 bg-slate-900 hover:bg-teal-600 text-white font-medium text-lg rounded-full shadow-xl hover:shadow-2xl hover:shadow-teal-500/20 transition-all duration-300 flex items-center gap-3 overflow-hidden"
        >
          <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
          <Stethoscope className="w-5 h-5" />
          <span>Start Health Assessment</span>
          <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </motion.button>
      </div>

      {/* Footer Trust Indicators */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="absolute bottom-8 flex gap-8 text-sm font-medium text-slate-400"
      >
        <span className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-teal-500" /> HIPAA Compliant
        </span>
        <span className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-teal-500" /> Real-time Vitals
        </span>
      </motion.div>
    </div>
  );
}
