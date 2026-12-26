import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, KeyRound, Lock, ShieldAlert, UserCheck } from 'lucide-react';
import { PlcLogo } from '../../components/PlcLogo';
import { usePlc } from '../../context/PlcContext';
import type { UserRole } from '../../types/plc';

export const PortalLoginPage: React.FC = () => {
  const {
    state,
    navigate,
    ensureOwnerPasswordConfigured,
    verifyAndSignIn,
    signInDemoRole,
  } = usePlc();

  const hasAccounts = state.users.length > 0;
  const [mode, setMode] = useState<'signin' | 'setup'>(hasAccounts ? 'signin' : 'setup');
  const [fullName, setFullName] = useState('PeerZada Syed Shafayat Asghar Gillani');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Enter a valid email address for the Owner / Super Admin account.');
      return;
    }
    if (password.length < 6 || password.length > 128) {
      setError('Password must be between 6 and 128 characters.');
      return;
    }
    setBusy(true);
    try {
      await ensureOwnerPasswordConfigured(fullName, email, password);
      navigate('/plc-portal/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialise owner account.');
    } finally {
      setBusy(false);
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (failedAttempts >= 5) {
      setError('Too many failed attempts in this session. Please wait before trying again.');
      return;
    }
    setBusy(true);
    try {
      const result = await verifyAndSignIn(email, password);
      if (result.ok) {
        setFailedAttempts(0);
        navigate('/plc-portal/dashboard');
      } else {
        setFailedAttempts((c) => c + 1);
        setError(result.error || 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRolePreview = (role: UserRole) => {
    signInDemoRole(role);
    navigate('/plc-portal/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#101411] text-white flex flex-col lg:flex-row">
      {/* Left Brand Column */}
      <div className="lg:w-[46%] bg-gradient-to-br from-[#064D2C] via-[#07361F] to-[#101411] p-8 sm:p-14 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#C5A56A]/25">
        <div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#C5A56A] hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Public Website
          </button>

          <div className="mt-12 flex items-center gap-5">
            <PlcLogo size={88} logoDataUrl={state.media.logoDataUrl} className="shadow-2xl shadow-black/50" />
            <div>
              <p className="text-[11px] font-semibold tracking-[0.18em] text-[#C5A56A]">
                Authorised Personnel Only
              </p>
              <h1 className="font-display text-3xl sm:text-4xl text-white leading-tight mt-1">
                PLC Practice Management System
              </h1>
            </div>
          </div>

          <p className="mt-8 text-sm leading-relaxed text-[#EDF4EF]/85 max-w-md">
            Separate internal workspace for Pakistan Lawyers Company, Sialkot. Manage clients,
            cases, court hearings, daily diary entries, judges directory, and bilingual English/Urdu
            AI-assisted legal drafting.
          </p>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 space-y-2 text-xs text-[#BFC8C4]/85">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#C5A56A] shrink-0 mt-0.5" />
            <p>
              <strong>Storage Mode:</strong> Running in local browser mode (no external database
              connected as requested). Passwords created here are salted and hashed with server-side{' '}
              <code>scrypt</code>. Avoid entering live privileged client files until a hosted
              database and encrypted storage backend are connected.
            </p>
          </div>
          <p className="pl-6 text-[11px] text-[#BFC8C4]/70">
            Internal portal routes emit <code>X-Robots-Tag: noindex, nofollow</code>.
          </p>
        </div>
      </div>

      {/* Right Login Column */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-[#FAF9F4] text-[#202923]">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#08783C] mb-2">
            <Lock className="w-3.5 h-3.5" />
            Secure Chamber Access
          </div>
          <h2 className="font-display text-3xl text-[#101411]">
            {mode === 'setup' ? 'Initialise Owner Account' : 'Sign in to PLC Portal'}
          </h2>
          <p className="mt-1.5 text-xs text-[#4F6156]">
            {mode === 'setup'
              ? 'Choose any email address and password (6+ characters) to create your Owner / Super Admin login.'
              : 'Enter your authorised chamber email and password.'}
          </p>

          {hasAccounts && (
            <div className="mt-5 inline-flex bg-[#EEF1EF] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setError('');
                }}
                className={`px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'signin' ? 'bg-white text-[#064D2C] shadow-sm' : 'text-[#4F6156]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('setup');
                  setError('');
                }}
                className={`px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === 'setup' ? 'bg-white text-[#064D2C] shadow-sm' : 'text-[#4F6156]'
                }`}
              >
                Add Owner Account
              </button>
            </div>
          )}

          {error && (
            <div className="mt-5 p-3.5 bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          <form
            onSubmit={mode === 'setup' ? handleSetup : handleSignIn}
            className="mt-6 space-y-4 bg-white border border-[#174A32]/15 p-6"
          >
            {mode === 'setup' && (
              <label className="block">
                <span className="text-xs font-semibold text-[#202923]">Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
                />
              </label>
            )}

            <label className="block">
              <span className="text-xs font-semibold text-[#202923]">Email Address</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@chamber.pk"
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-[#202923]">Password</span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'setup' ? 'Minimum 6 characters' : 'Enter your password'}
                className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-[#174A32]/25 bg-[#FAF9F4] focus:bg-white focus:border-[#064D2C] outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#064D2C] text-white text-xs font-bold tracking-[0.04em] hover:bg-[#08783C] disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              {busy
                ? 'Verifying...'
                : mode === 'setup'
                  ? 'Create Owner Account & Enter Portal'
                  : 'Sign In Securely'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Direct Local Role Testing Buttons */}
          <div className="mt-7 pt-6 border-t border-[#174A32]/15">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-[#4F6156] mb-3">
              <UserCheck className="w-3.5 h-3.5 text-[#08783C]" />
              Local Preview Access (Role-Based Permissions)
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { role: 'owner', label: 'Owner / Super Admin' },
                  { role: 'advocate', label: 'Advocate' },
                  { role: 'executive', label: 'Executive Member' },
                  { role: 'clerk', label: 'Clerk (Restricted)' },
                ] as { role: UserRole; label: string }[]
              ).map((item) => (
                <button
                  key={item.role}
                  type="button"
                  onClick={() => handleRolePreview(item.role)}
                  className="py-2.5 px-3 text-left border border-[#174A32]/20 bg-white hover:border-[#064D2C] hover:bg-[#EDF4EF] transition-colors text-xs font-semibold text-[#174A32] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <p className="mt-2.5 text-[11px] text-[#4F6156]/80">
              Clerks cannot view confidential discussion notes, privileged documents, AI drafting,
              reports, or audit logs.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
