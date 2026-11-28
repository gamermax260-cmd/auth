import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { Navbar } from './Navbar.jsx';

export const AuthLayout = ({ children, title, subtitle }) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      <Navbar />
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-8 backdrop-blur-xl">
            {(title || subtitle) && (
              <div className="text-center mb-6">
                <div className="inline-flex p-3 bg-indigo-950/60 border border-indigo-700/40 rounded-xl mb-3">
                  <ShieldCheck className="w-7 h-7 text-indigo-400" />
                </div>
                {title && <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>}
                {subtitle && <p className="text-sm text-slate-400 mt-1.5">{subtitle}</p>}
              </div>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};
