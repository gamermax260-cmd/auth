import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Home } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-4">
      <div className="text-center max-w-md">
        <div className="inline-flex p-4 bg-indigo-950/60 border border-indigo-700/40 rounded-2xl mb-4">
          <ShieldAlert className="w-12 h-12 text-indigo-400" />
        </div>
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-2">404</h1>
        <h2 className="text-xl font-semibold text-slate-200 mb-3">Page Not Found</h2>
        <p className="text-sm text-slate-400 mb-6">
          The requested authentication page or endpoint doesn't exist or you don't have permission to access it.
        </p>
        <Link to="/">
          <Button icon={Home}>Return to Home</Button>
        </Link>
      </div>
    </div>
  );
};
