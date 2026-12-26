import React, { useState } from 'react';
import {
  Check,
  Cloud,
  CloudOff,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { downloadCompleteChamberDossierPdf } from '../../lib/exportReportsPdf';
import { CLOUD_OWNER_EMAIL } from '../../lib/firebase';
import firebaseConfig from '../../../firebase-applet-config.json';

const FIREBASE_AUTH_SETTINGS_URL = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

export const CloudSyncBar: React.FC = () => {
  const {
    state,
    cloudUser,
    cloudAuthReady,
    isCloudAdmin,
    cloudSyncing,
    cloudError,
    cloudErrorCode,
    cloudNotice,
    authorizedAdminEmails,
    clearCloudMessages,
    signInCloudAdmin,
    signOutCloudAdmin,
    syncLocalAssetsToCloud,
    grantCloudAdminEmail,
    revokeCloudAdminEmail,
  } = usePlc();

  const [localDone, setLocalDone] = useState(false);
  const [showHandover, setShowHandover] = useState(false);
  const [clientEmail, setClientEmail] = useState('');
  const [clientLabel, setClientLabel] = useState('');
  const [copiedDomain, setCopiedDomain] = useState(false);

  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  const handleSyncAll = async () => {
    setLocalDone(false);
    const res = await syncLocalAssetsToCloud();
    if (res) setLocalDone(true);
  };

  const handleCopyDomain = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopiedDomain(true);
      window.setTimeout(() => setCopiedDomain(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = currentHost;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopiedDomain(true);
        window.setTimeout(() => setCopiedDomain(false), 2000);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleAddClientEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientEmail.trim()) return;
    const ok = await grantCloudAdminEmail(clientEmail, clientLabel || 'Client Owner');
    if (ok) {
      setClientEmail('');
      setClientLabel('');
    }
  };

  if (!cloudAuthReady) {
    return (
      <div className="bg-white border border-[#174A32]/15 p-4 flex items-center gap-2.5 text-xs text-[#4F6156]">
        <Loader2 className="w-4 h-4 animate-spin text-[#064D2C]" />
        <span>Checking permanent cloud sync status...</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {!cloudUser && (
        <div className="bg-[#064D2C] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#064D2C]">
          <div className="flex items-start gap-3 min-w-0">
            <CloudOff className="w-5 h-5 text-[#C5A56A] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-bold leading-snug">
                Connect Google Cloud Sync to Save Photos, Daily Diaries &amp; All Chamber Data Permanently
              </p>
              <p className="text-xs text-[#EDF4EF]/85 leading-relaxed">
                Sign in with <span className="font-semibold text-[#C5A56A]">{CLOUD_OWNER_EMAIL}</span> or any client Google email authorized under <span className="font-semibold">Client Handover</span>. Public photos/blogs stay live for visitors, while private daily diaries, clients, cases &amp; documents stay locked strictly for authorized admins.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={cloudSyncing}
            onClick={signInCloudAdmin}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-extrabold hover:bg-[#d6b77b] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {cloudSyncing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            Connect Google Cloud Sync
          </button>
        </div>
      )}

      {cloudUser && !isCloudAdmin && (
        <div className="bg-amber-50 border border-amber-300 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-start gap-2.5">
            <CloudOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Account Not Authorized Yet ({cloudUser.email || 'Unknown'})</p>
              <p className="mt-0.5 text-amber-900">
                Sign in with <span className="font-semibold">{CLOUD_OWNER_EMAIL}</span> or ask the current admin to add <span className="font-semibold">{cloudUser.email}</span> inside <span className="font-semibold">Client Handover</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOutCloudAdmin}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 border border-amber-400 bg-white text-amber-950 font-bold hover:bg-amber-100 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out &amp; Switch
          </button>
        </div>
      )}

      {cloudUser && isCloudAdmin && (
        <div className="bg-[#EDF4EF] border border-[#08783C]/35 p-4 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
            <div className="flex items-start gap-2.5 min-w-0">
              <ShieldCheck className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-[#064D2C]">
                  Cloud Sync Active — {cloudUser.email}
                </p>
                <p className="text-[#4F6156] mt-0.5">
                  Photos &amp; published blogs save permanently for visitors. Daily diaries, clients, cases, hearings &amp; documents save privately (admin-only) in Firebase Cloud.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={cloudSyncing}
                onClick={handleSyncAll}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#064D2C] text-white text-xs font-bold hover:bg-[#08783C] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {cloudSyncing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5" />
                )}
                {localDone ? 'Re-sync All Data to Cloud' : 'Sync All Photos & Chamber Records'}
              </button>
              <button
                type="button"
                onClick={() => downloadCompleteChamberDossierPdf(state)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#C5A56A] text-[#101411] text-xs font-bold hover:bg-[#d6b77b] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Chamber PDF
              </button>
              <button
                type="button"
                onClick={() => setShowHandover((v) => !v)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#174A32]/30 bg-white text-[#064D2C] text-xs font-bold hover:bg-[#FAF9F4] cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                Client Handover ({authorizedAdminEmails.length + 1})
              </button>
              <button
                type="button"
                onClick={signOutCloudAdmin}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#174A32]/25 bg-white text-[#174A32] text-xs font-semibold hover:bg-[#FAF9F4] cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect
              </button>
            </div>
          </div>

          {showHandover && (
            <div className="bg-white border border-[#174A32]/20 p-4 space-y-3 text-xs">
              <div>
                <p className="font-bold text-[#101411]">
                  Client Handover — Authorized Google Accounts
                </p>
                <p className="text-[#4F6156] mt-0.5 leading-relaxed">
                  Add your client&apos;s Gmail here before handing over the website. They will be able to click <strong>Connect Google Cloud Sync</strong> with their own Google account and keep managing all uploaded photos and blogs with zero re-uploading.
                </p>
              </div>

              <form onSubmit={handleAddClientEmail} className="grid grid-cols-1 sm:grid-cols-[1fr_200px_auto] gap-2">
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="client.chamber@gmail.com"
                  className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] text-xs outline-none focus:border-[#064D2C]"
                />
                <input
                  type="text"
                  value={clientLabel}
                  onChange={(e) => setClientLabel(e.target.value)}
                  placeholder="Label (e.g., Client Owner)"
                  className="px-3 py-2 border border-[#174A32]/25 bg-[#FAF9F4] text-xs outline-none focus:border-[#064D2C]"
                />
                <button
                  type="submit"
                  disabled={cloudSyncing}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#064D2C] text-white font-bold hover:bg-[#08783C] cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Authorize Email
                </button>
              </form>

              <div className="divide-y divide-[#174A32]/10 border border-[#174A32]/12">
                <div className="px-3 py-2 flex items-center justify-between gap-2 bg-[#FAF9F4]">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#101411] truncate">{CLOUD_OWNER_EMAIL}</p>
                    <p className="text-[11px] text-[#4F6156]">Primary Setup Owner (Firebase Console Project)</p>
                  </div>
                  <span className="text-[10.5px] font-bold text-[#08783C] whitespace-nowrap">Primary</span>
                </div>
                {authorizedAdminEmails.length === 0 ? (
                  <p className="px-3 py-2.5 text-[11px] text-[#4F6156]">
                    No client Gmail added yet. Enter the client&apos;s Google email above when ready to hand over.
                  </p>
                ) : (
                  authorizedAdminEmails.map((entry) => (
                    <div key={entry.email} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#101411] truncate">{entry.email}</p>
                        <p className="text-[11px] text-[#4F6156] truncate">{entry.label}</p>
                      </div>
                      <button
                        type="button"
                        disabled={cloudSyncing}
                        onClick={() => revokeCloudAdminEmail(entry.email)}
                        className="p-1.5 border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer shrink-0"
                        aria-label={`Remove ${entry.email}`}
                        title="Remove access"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {cloudNotice && (
        <div className="p-3 bg-[#EDF4EF] border border-[#08783C]/35 text-xs font-semibold text-[#064D2C] flex items-center justify-between gap-2">
          <span>{cloudNotice}</span>
          <button
            type="button"
            onClick={clearCloudMessages}
            className="text-[#064D2C]/70 hover:text-[#064D2C] cursor-pointer shrink-0"
            aria-label="Dismiss cloud notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {cloudErrorCode === 'auth/unauthorized-domain' && (
        <div className="p-4 bg-amber-50 border border-amber-400 text-xs text-amber-950 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-bold text-sm">One-Time Setup Required: Authorize This Domain in Firebase</p>
              <p className="mt-1 text-amber-900 leading-relaxed">
                Firebase blocks Google login until the live website domain is added to <strong>Authorized domains</strong>. Add the domain below once (takes ~15 seconds), then click <strong>Connect Google Cloud Sync</strong> again:
              </p>
            </div>
            <button
              type="button"
              onClick={clearCloudMessages}
              className="text-amber-900/70 hover:text-amber-950 cursor-pointer shrink-0"
              aria-label="Dismiss domain notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="px-2.5 py-1.5 bg-white border border-amber-300 font-mono text-[11px] break-all select-all">
              {currentHost || 'your-domain.vercel.app'}
            </code>
            <button
              type="button"
              onClick={handleCopyDomain}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-900 text-white font-bold hover:bg-amber-950 cursor-pointer whitespace-nowrap"
            >
              {copiedDomain ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDomain ? 'Copied!' : 'Copy Domain'}
            </button>
            <a
              href={FIREBASE_AUTH_SETTINGS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-amber-400 bg-white text-amber-950 font-bold hover:bg-amber-100 whitespace-nowrap"
            >
              Open Firebase Auth Settings
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <p className="text-[11px] text-amber-900">
            Path: <strong>Firebase Console → Authentication → Settings → Authorized domains → Add domain</strong> → paste above → Save.
          </p>
        </div>
      )}

      {cloudError && cloudErrorCode !== 'auth/unauthorized-domain' && (
        <div className="p-3 bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-center justify-between gap-2">
          <span>{cloudError}</span>
          <button
            type="button"
            onClick={clearCloudMessages}
            className="text-red-800/70 hover:text-red-900 cursor-pointer shrink-0"
            aria-label="Dismiss cloud error"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
