import React from 'react';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

export const Alert = ({ type = 'error', message, onClose }) => {
  if (!message) return null;

  const styles = {
    error: {
      bg: 'bg-red-950/50 border-red-800 text-red-200',
      icon: <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
    },
    success: {
      bg: 'bg-emerald-950/50 border-emerald-800 text-emerald-200',
      icon: <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
    },
    info: {
      bg: 'bg-sky-950/50 border-sky-800 text-sky-200',
      icon: <Info className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
    }
  };

  const currentStyle = styles[type] || styles.error;

  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-lg border text-sm ${currentStyle.bg} mb-4 transition-all duration-200`}>
      {currentStyle.icon}
      <div className="flex-1 font-medium leading-relaxed">{message}</div>
      {onClose && (
        <button
          onClick={onClose}
          type="button"
          className="text-slate-400 hover:text-slate-200 transition-colors p-0.5"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
