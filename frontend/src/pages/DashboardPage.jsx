import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { Navbar } from '../components/layout/Navbar.jsx';
import { Button } from '../components/common/Button.jsx';
import { Alert } from '../components/common/Alert.jsx';
import { Loader } from '../components/common/Loader.jsx';
import { authApi } from '../api/auth.api.js';
import {
  ShieldCheck,
  User,
  Mail,
  Calendar,
  Laptop,
  Smartphone,
  LogOut,
  RefreshCw,
  Clock,
  Key
} from 'lucide-react';

export const DashboardPage = () => {
  const { user, accessToken, logoutAll } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [tokenDecoded, setTokenDecoded] = useState(null);

  // Decode JWT access token locally for audit & verification display
  useEffect(() => {
    if (accessToken) {
      try {
        const parts = accessToken.split('.');
        if (parts.length === 3) {
          const payload = JSON.parse(atob(parts[1]));
          setTokenDecoded(payload);
        }
      } catch (e) {
        console.error('Failed to parse in-memory token payload', e);
      }
    }
  }, [accessToken]);

  const fetchSessions = async () => {
    setLoadingSessions(true);
    setSessionError('');
    try {
      const response = await authApi.getSessions();
      if (response.data.success) {
        setSessions(response.data.data.sessions || []);
      }
    } catch (err) {
      setSessionError('Could not retrieve active sessions.');
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleLogoutAll = async () => {
    if (!window.confirm('Are you sure you want to log out from all devices? This will invalidate all active sessions.')) {
      return;
    }

    setLoggingOutAll(true);
    try {
      await logoutAll();
      // AuthContext handles clearing state and ProtectedRoute navigates to /login
    } catch (err) {
      setSessionError('Failed to log out all devices.');
      setLoggingOutAll(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-indigo-950/80 via-slate-900 to-slate-900 border border-indigo-900/40 rounded-2xl p-6 sm:p-8 mb-8 shadow-xl">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Welcome back, {user?.name}!</h1>
                <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5" />
                  {user?.email}
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800">
                    Verified
                  </span>
                </p>
              </div>
            </div>

            <Button
              variant="danger"
              size="sm"
              icon={LogOut}
              isLoading={loggingOutAll}
              onClick={handleLogoutAll}
            >
              Logout From All Devices
            </Button>
          </div>
        </div>

        <Alert type="error" message={sessionError} onClose={() => setSessionError('')} />
        <Alert type="success" message={actionSuccess} onClose={() => setActionSuccess('')} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Column 1 & 2: Active Sessions & Security Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Active Sessions Panel */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Laptop className="w-5 h-5 text-indigo-400" />
                    Active Sessions ({sessions.length})
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Devices currently authenticated with an active refresh token
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon={RefreshCw}
                  onClick={fetchSessions}
                  isLoading={loadingSessions}
                >
                  Refresh
                </Button>
              </div>

              {loadingSessions ? (
                <Loader size="md" text="Loading sessions..." />
              ) : sessions.length === 0 ? (
                <p className="text-sm text-slate-400 py-4 text-center">No active sessions found.</p>
              ) : (
                <div className="space-y-3">
                  {sessions.map((sess) => (
                    <div
                      key={sess._id}
                      className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:border-slate-600 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-lg bg-slate-700/50 text-indigo-400 mt-0.5">
                          {sess.device === 'Mobile' ? (
                            <Smartphone className="w-5 h-5" />
                          ) : (
                            <Laptop className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-white flex items-center gap-2">
                            <span>{sess.browser || 'Unknown Browser'}</span>
                            <span className="text-xs text-slate-400">on {sess.os || 'Unknown OS'}</span>
                          </div>
                          <div className="text-xs text-slate-400 mt-1 flex flex-wrap gap-x-4 gap-y-1">
                            <span>IP: <strong className="text-slate-300">{sess.ipAddress}</strong></span>
                            <span>Last Active: {formatDate(sess.lastActive)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-500 font-mono self-end sm:self-center">
                        Expires: {formatDate(sess.expiresAt)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Architecture Highlights */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h3 className="text-base font-bold text-white mb-3 flex items-center gap-2">
                <Key className="w-5 h-5 text-indigo-400" />
                Security Architecture in Action
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-slate-300">
                <div className="p-3.5 rounded-lg bg-slate-800/40 border border-slate-700/50">
                  <span className="font-semibold text-indigo-300 block mb-1">Access Token in Memory</span>
                  Stored solely in React runtime memory. Not written to localStorage or sessionStorage, neutralizing persistence against XSS.
                </div>
                <div className="p-3.5 rounded-lg bg-slate-800/40 border border-slate-700/50">
                  <span className="font-semibold text-indigo-300 block mb-1">HttpOnly Refresh Cookie</span>
                  Protected with `HttpOnly`, `SameSite: Lax/Strict`, and path `/api/auth`. JavaScript cannot read it.
                </div>
                <div className="p-3.5 rounded-lg bg-slate-800/40 border border-slate-700/50">
                  <span className="font-semibold text-indigo-300 block mb-1">Refresh Token Rotation</span>
                  Every refresh exchange rotates both access and refresh tokens, hashing the new refresh token in MongoDB.
                </div>
                <div className="p-3.5 rounded-lg bg-slate-800/40 border border-slate-700/50">
                  <span className="font-semibold text-indigo-300 block mb-1">Reuse Detection</span>
                  Attempted replay of an old refresh token immediately revokes all active sessions for that user.
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Profile & Live JWT Inspection */}
          <div className="space-y-8">
            {/* User Profile Card */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-indigo-400" />
                User Profile
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase">User ID</label>
                  <p className="font-mono text-xs text-slate-200 break-all">{user?._id}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase">Name</label>
                  <p className="text-slate-200">{user?.name}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase">Email</label>
                  <p className="text-slate-200">{user?.email}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase">Status</label>
                  <p className="text-emerald-400 font-medium capitalize">{user?.accountStatus || 'active'}</p>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 uppercase">Member Since</label>
                  <p className="text-slate-200">{formatDate(user?.createdAt)}</p>
                </div>
              </div>
            </div>

            {/* In-Memory JWT Inspect Box */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg">
              <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-400" />
                In-Memory Access Token
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Inspection of current short-lived JWT payload held in client memory:
              </p>

              {tokenDecoded ? (
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-xs text-indigo-300 space-y-1 overflow-x-auto">
                  <p><span className="text-slate-500">User ID:</span> {tokenDecoded.id}</p>
                  <p><span className="text-slate-500">Email:</span> {tokenDecoded.email}</p>
                  <p>
                    <span className="text-slate-500">Issued At:</span>{' '}
                    {new Date(tokenDecoded.iat * 1000).toLocaleTimeString()}
                  </p>
                  <p>
                    <span className="text-slate-500">Expires At:</span>{' '}
                    {new Date(tokenDecoded.exp * 1000).toLocaleTimeString()}
                  </p>
                </div>
              ) : (
                <p className="text-xs text-slate-500 italic">No access token available</p>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
