import React, { useState } from 'react';
import { Cloud, CloudOff, CloudUpload, Loader2, LogOut, ShieldCheck, X } from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import { CLOUD_OWNER_EMAIL } from '../../lib/firebase';

export const CloudSyncBar: React.FC = () => {
  const {
    cloudUser,
    cloudAuthReady,
    isCloudAdmin,
    cloudSyncing,
    cloudError,
    cloudNotice,
    clearCloudMessages,
    signInCloudAdmin,
    signOutCloudAdmin,
    syncLocalAssetsToCloud,
  } = usePlc();
  const [localDone, setLocalDone] = useState(false);

  const handleSyncAll = async () => {
    setLocalDone(false);
    const res = await syncLocalAssetsToCloud();
    if (res) setLocalDone(true);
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
                Connect Google Cloud Sync to Save Photos Permanently
              </p>
              <p className="text-xs text-[#EDF4EF]/85 leading-relaxed">
                Sign in once with <span className="font-semibold text-[#C5A56A]">{CLOUD_OWNER_EMAIL}</span> so every uploaded photo, logo, executive portrait, and published article stays permanently visible for every visitor on every device.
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
              <p className="font-bold">Wrong Google Account ({cloudUser.email || 'Unknown'})</p>
              <p className="mt-0.5 text-amber-900">
                Only <span className="font-semibold">{CLOUD_OWNER_EMAIL}</span> can permanently update cloud photos and published articles.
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
        <div className="bg-[#EDF4EF] border border-[#08783C]/35 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-start gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#08783C] shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-[#064D2C]">
                Cloud Sync Active — {cloudUser.email}
              </p>
              <p className="text-[#4F6156] mt-0.5">
                Every new photo, logo, portrait, and published blog saves permanently in Firebase Cloud for all visitors.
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
              {localDone ? 'Re-sync Local Photos & Blogs' : 'Sync Existing Local Photos & Blogs to Cloud'}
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

      {cloudError && (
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
