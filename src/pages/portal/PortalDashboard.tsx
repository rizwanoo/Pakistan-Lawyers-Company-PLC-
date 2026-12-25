import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CheckSquare,
  ExternalLink,
  FileText,
  Gavel,
  History,
  Inbox,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Search,
  Settings,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { PlcLogo } from '../../components/PlcLogo';
import {
  BlogsAdminModule,
  CourtsJudgesModule,
  DocumentsLibraryModule,
  EnquiriesModule,
  ExecutivesMediaModule,
  FollowUpsModule,
  HearingsModule,
  ReportsModule,
  SettingsModule,
  UsersAuditModule,
} from '../../components/portal/AdminModules';
import { AiDraftingStudio } from '../../components/portal/AiDraftingStudio';
import { CalendarDiaryModule } from '../../components/portal/CalendarDiaryModule';
import { CasesModule, ClientsModule } from '../../components/portal/ClientCaseModules';
import { usePlc } from '../../context/PlcContext';
import { getTodayPKT } from '../../data/defaults';
import type { PortalTab } from '../../types/plc';

interface NavItem {
  id: PortalTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  requires?: 'ai' | 'reports' | 'users' | 'audit' | 'settings';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'cases', label: 'Cases', icon: Briefcase },
  { id: 'diary', label: 'Daily Diary', icon: BookOpen },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'hearings', label: 'Hearings', icon: Gavel },
  { id: 'courts', label: 'Judges & Courts', icon: Landmark },
  { id: 'followups', label: 'Follow-ups', icon: CheckSquare },
  { id: 'ai-drafting', label: 'AI Counsel & Drafting', icon: Sparkles, requires: 'ai' },
  { id: 'documents', label: 'Legal Documents', icon: FileText },
  { id: 'blogs', label: 'Blogs, Articles & Updates', icon: Newspaper },
  { id: 'enquiries', label: 'Enquiries', icon: Inbox },
  { id: 'executives', label: 'Executive Members', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3, requires: 'reports' },
  { id: 'users', label: 'User Management', icon: UserCog, requires: 'users' },
  { id: 'audit', label: 'Audit Logs', icon: History, requires: 'audit' },
  { id: 'settings', label: 'Settings', icon: Settings, requires: 'settings' },
];

export const PortalDashboard: React.FC<{ initialTab?: PortalTab }> = ({ initialTab = 'overview' }) => {
  const {
    state,
    session,
    permissions,
    navigate,
    logout,
    loadDemoRecords,
    storageError,
  } = usePlc();

  const [tab, setTab] = useState<PortalTab>(initialTab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const today = getTodayPKT();

  const visibleNav = useMemo(() => {
    return NAV_ITEMS.filter((item) => {
      if (item.requires === 'ai') return permissions.canUseAiDrafting;
      if (item.requires === 'reports') return permissions.canViewReports;
      if (item.requires === 'users') return permissions.canManageUsers;
      if (item.requires === 'audit') return permissions.canViewAuditLogs;
      if (item.requires === 'settings') return permissions.canManageSettings;
      return true;
    });
  }, [permissions]);

  // Live computed metrics (zero hardcoded demo numbers)
  const totalClients = state.clients.filter((c) => !c.archived).length;
  const activeCases = state.cases.filter(
    (c) => !c.archived && !['Completed', 'Closed', 'Archived'].includes(c.status)
  ).length;
  const pendingCases = state.cases.filter(
    (c) => ['Under Review', 'Pending Hearing', 'Awaiting Order', 'Follow-up Required'].includes(c.status)
  ).length;
  const todaysAppointments = state.calendarEvents.filter((e) => e.date === today);
  const upcomingHearings = state.hearings
    .filter((h) => h.hearingDate >= today)
    .sort((a, b) => a.hearingDate.localeCompare(b.hearingDate));
  const pendingFollowUps = state.followUps.filter((f) => !f.completed);
  const overdueTasks = pendingFollowUps.filter((f) => f.dueDate < today);
  const recentCases = [...state.cases]
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .slice(0, 5);

  const notifications = useMemo(() => {
    const list: { id: string; title: string; meta: string; urgent: boolean }[] = [];
    overdueTasks.forEach((t) =>
      list.push({ id: `ov-${t.id}`, title: `Overdue: ${t.title}`, meta: `Due ${t.dueDate}`, urgent: true })
    );
    upcomingHearings.slice(0, 4).forEach((h) =>
      list.push({
        id: `hr-${h.id}`,
        title: `Hearing: ${h.caseTitle}`,
        meta: `${h.hearingDate} ${h.hearingTime} · ${h.courtName || 'Court TBD'}`,
        urgent: h.hearingDate === today,
      })
    );
    todaysAppointments.slice(0, 4).forEach((e) =>
      list.push({
        id: `ap-${e.id}`,
        title: `Today: ${e.title}`,
        meta: `${e.startTime} · ${e.eventType}`,
        urgent: false,
      })
    );
    return list;
  }, [overdueTasks, today, todaysAppointments, upcomingHearings]);

  const searchMatches = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; sub: string; target: PortalTab }[] = [];
    state.clients.forEach((c) => {
      if (c.fullName.toLowerCase().includes(q) || c.caseNumber.toLowerCase().includes(q)) {
        results.push({ label: c.fullName, sub: `Client · ${c.caseNumber || c.city}`, target: 'clients' });
      }
    });
    state.cases.forEach((cs) => {
      if (cs.caseTitle.toLowerCase().includes(q) || cs.caseNumber.toLowerCase().includes(q)) {
        results.push({ label: cs.caseTitle, sub: `Case · ${cs.caseNumber}`, target: 'cases' });
      }
    });
    return results.slice(0, 6);
  }, [globalSearch, state.cases, state.clients]);

  const switchTab = (next: PortalTab) => {
    setTab(next);
    setSidebarOpen(false);
    if (next === 'ai-drafting') {
      window.history.replaceState({}, '', '/plc-portal/ai-drafting');
    } else {
      window.history.replaceState({}, '', '/plc-portal/dashboard');
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-clip flex bg-[#F4F6F4] text-[#202923]">
      {/* Sidebar Overlay (mobile & tablet) */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-[100dvh] w-[82vw] max-w-[272px] lg:w-[262px] bg-[#101411] text-white flex flex-col shrink-0 transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => switchTab('overview')}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <PlcLogo size={46} logoDataUrl={state.media.logoDataUrl} />
            <div>
              <p className="font-display text-base leading-tight text-white">PLC Portal</p>
              <p className="text-[10.5px] text-[#C5A56A] tracking-[0.06em]">Practice Suite</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-white/75 cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#064D2C] text-white'
                    : 'text-[#BFC8C4] hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C5A56A]' : 'text-[#BFC8C4]/75'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-[#BFC8C4] hover:text-white cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Public Website
          </button>
          <button
            type="button"
            onClick={() => logout()}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-red-300 hover:bg-white/5 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Portal Header */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 bg-white border-b border-[#174A32]/12 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 text-[#174A32] hover:bg-[#EDF4EF] cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl text-[#101411] truncate capitalize">
                {visibleNav.find((n) => n.id === tab)?.label ?? 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setShowNotifications(false);
              }}
              className="md:hidden p-2 border border-[#174A32]/15 hover:bg-[#EDF4EF] cursor-pointer"
              aria-label="Search clients and cases"
            >
              <Search className="w-4 h-4 text-[#174A32]" />
            </button>

            {/* Desktop/Tablet Global Search */}
            <div className="relative hidden md:block">
              <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick find client or case..."
                className="pl-8 pr-3 py-1.5 text-xs border border-[#174A32]/20 bg-[#FAF9F4] w-48 lg:w-56 outline-none focus:border-[#064D2C]"
              />
              {searchMatches.length > 0 && (
                <div className="absolute right-0 mt-1 w-72 bg-white border border-[#174A32]/20 shadow-lg z-40 divide-y divide-[#174A32]/10">
                  {searchMatches.map((m, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        switchTab(m.target);
                        setGlobalSearch('');
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-[#EDF4EF] cursor-pointer"
                    >
                      <div className="font-semibold text-[#101411]">{m.label}</div>
                      <div className="text-[11px] text-[#4F6156]">{m.sub}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Centre */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((v) => !v);
                  setMobileSearchOpen(false);
                }}
                className="relative p-2 border border-[#174A32]/15 hover:bg-[#EDF4EF] cursor-pointer"
                aria-label="Reminders and notifications"
              >
                <Bell className="w-4 h-4 text-[#174A32]" />
                {notifications.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#064D2C] text-white text-[9px] font-bold px-1.5 py-0.2 tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>
              {showNotifications && (
                <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[62px] sm:top-full sm:mt-2 sm:w-80 max-h-[70dvh] overflow-y-auto bg-white border border-[#174A32]/20 shadow-xl z-40 p-3 space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-[#174A32]/12">
                    <span className="text-xs font-bold text-[#101411]">Reminders (PKT)</span>
                    <button type="button" onClick={() => setShowNotifications(false)} className="text-[11px] text-[#4F6156] cursor-pointer">Close</button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#4F6156] py-3 text-center">No urgent reminders.</p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className={`p-2 text-xs border ${n.urgent ? 'bg-amber-50 border-amber-200' : 'bg-[#FAF9F4] border-[#174A32]/10'}`}>
                        <p className="font-semibold text-[#101411]">{n.title}</p>
                        <p className="text-[11px] text-[#4F6156] tabular-nums">{n.meta}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Profile Summary */}
            <div className="hidden sm:block text-right pl-2 border-l border-[#174A32]/15">
              <p className="text-xs font-bold text-[#101411] leading-tight max-w-[140px] truncate">{session?.fullName}</p>
              <p className="text-[10.5px] text-[#08783C] font-semibold uppercase tracking-[0.04em]">
                {session?.role} · {today}
              </p>
            </div>
          </div>
        </header>

        {/* Mobile Quick Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden bg-white border-b border-[#174A32]/15 px-3 py-2.5 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                autoFocus
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Quick find client or case..."
                className="pl-8 pr-8 py-2 text-xs border border-[#174A32]/20 bg-[#FAF9F4] w-full outline-none focus:border-[#064D2C]"
              />
              {globalSearch && (
                <button
                  type="button"
                  onClick={() => setGlobalSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#4F6156]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {searchMatches.length > 0 && (
              <div className="border border-[#174A32]/15 divide-y divide-[#174A32]/10 bg-[#FAF9F4]">
                {searchMatches.map((m, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      switchTab(m.target);
                      setGlobalSearch('');
                      setMobileSearchOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-[#EDF4EF] cursor-pointer"
                  >
                    <div className="font-semibold text-[#101411]">{m.label}</div>
                    <div className="text-[11px] text-[#4F6156]">{m.sub}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <main className="flex-1 min-w-0 p-3.5 sm:p-5 lg:p-8 max-w-[1440px] w-full mx-auto space-y-5 sm:space-y-6">
          {storageError && (
            <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
              {storageError}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6">
              {/* Storage Notice & Optional Anonymized Demo Action */}
              {state.clients.length === 0 && state.cases.length === 0 && (
                <div className="bg-[#064D2C] text-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.14em] text-[#C5A56A]">
                      Clean Chamber Workspace · Local Mode
                    </p>
                    <h2 className="font-display text-2xl mt-1">
                      Welcome, {session?.fullName}
                    </h2>
                    <p className="text-xs text-[#EDF4EF]/85 mt-1 max-w-xl">
                      Your portal starts clean with zero fake client records. Add your first real entry
                      below, upload your authentic PLC logo and lawyer portraits in Executive Members, or
                      load clearly labelled anonymized sample records to preview every workflow.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row flex-wrap gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => switchTab('executives')}
                      className="px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-bold cursor-pointer text-center"
                    >
                      Upload Brand &amp; Lawyer Photos
                    </button>
                    <button
                      type="button"
                      onClick={loadDemoRecords}
                      className="px-4 py-2.5 border border-white/35 text-white text-xs font-semibold hover:bg-white/10 cursor-pointer text-center"
                    >
                      Load Anonymized Sample Data
                    </button>
                  </div>
                </div>
              )}

              {/* Live KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 2xl:grid-cols-8 gap-2.5 sm:gap-4 tabular-nums">
                {[
                  { label: 'Total Clients', val: totalClients, onClick: () => switchTab('clients') },
                  { label: 'Active Cases', val: activeCases, onClick: () => switchTab('cases') },
                  { label: 'Pending Cases', val: pendingCases, onClick: () => switchTab('cases') },
                  { label: "Today's Appts", val: todaysAppointments.length, onClick: () => switchTab('diary') },
                  { label: 'Upcoming Hearings', val: upcomingHearings.length, onClick: () => switchTab('hearings') },
                  { label: 'Pending Follow-ups', val: pendingFollowUps.length, onClick: () => switchTab('followups') },
                  { label: 'Overdue Tasks', val: overdueTasks.length, onClick: () => switchTab('followups'), warn: overdueTasks.length > 0 },
                  { label: 'Published Blogs', val: state.blogs.filter((b) => b.published).length, onClick: () => switchTab('blogs') },
                ].map((kpi) => (
                  <button
                    key={kpi.label}
                    type="button"
                    onClick={kpi.onClick}
                    className={`bg-white border p-3 sm:p-4 text-left hover:border-[#064D2C] transition-colors cursor-pointer ${
                      kpi.warn ? 'border-amber-400' : 'border-[#174A32]/15'
                    }`}
                  >
                    <p className="text-[10.5px] sm:text-[11px] font-semibold text-[#4F6156] leading-snug">{kpi.label}</p>
                    <p className={`font-display text-2xl sm:text-3xl mt-1 ${kpi.warn ? 'text-amber-700' : 'text-[#064D2C]'}`}>
                      {kpi.val}
                    </p>
                  </button>
                ))}
              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap gap-2.5">
                <button type="button" onClick={() => switchTab('clients')} className="px-4 py-2.5 bg-[#064D2C] text-white text-xs font-bold cursor-pointer hover:bg-[#08783C]">
                  + Add New Client
                </button>
                <button type="button" onClick={() => switchTab('cases')} className="px-4 py-2.5 bg-white border border-[#174A32]/25 text-[#064D2C] text-xs font-semibold cursor-pointer hover:bg-[#EDF4EF]">
                  + Create New Case
                </button>
                <button type="button" onClick={() => switchTab('calendar')} className="px-4 py-2.5 bg-white border border-[#174A32]/25 text-[#064D2C] text-xs font-semibold cursor-pointer hover:bg-[#EDF4EF]">
                  Schedule Appointment
                </button>
                <button type="button" onClick={() => switchTab('hearings')} className="px-4 py-2.5 bg-white border border-[#174A32]/25 text-[#064D2C] text-xs font-semibold cursor-pointer hover:bg-[#EDF4EF]">
                  Add Court Hearing
                </button>
                <button type="button" onClick={() => switchTab('diary')} className="px-4 py-2.5 bg-white border border-[#174A32]/25 text-[#064D2C] text-xs font-semibold cursor-pointer hover:bg-[#EDF4EF]">
                  Open Daily Diary
                </button>
                <button type="button" onClick={() => switchTab('blogs')} className="px-4 py-2.5 bg-white border border-[#174A32]/25 text-[#064D2C] text-xs font-bold cursor-pointer hover:bg-[#EDF4EF]">
                  + Publish Blog / Article
                </button>
                {permissions.canUseAiDrafting && (
                  <button type="button" onClick={() => switchTab('ai-drafting')} className="px-4 py-2.5 bg-[#C5A56A] text-[#101411] text-xs font-bold cursor-pointer hover:bg-[#d8b97e]">
                    Draft Legal Document (EN / اردو)
                  </button>
                )}
              </div>

              {/* Overview Lists */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white border border-[#174A32]/15 p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/12">
                    <h3 className="font-display text-lg text-[#101411]">Today&apos;s Appointments</h3>
                    <button type="button" onClick={() => switchTab('diary')} className="text-[11px] font-semibold text-[#064D2C] cursor-pointer">View Diary</button>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {todaysAppointments.length === 0 ? (
                      <p className="text-[#4F6156] py-6 text-center">No appointments scheduled for today ({today}).</p>
                    ) : (
                      todaysAppointments.map((ev) => (
                        <div key={ev.id} className="p-2.5 bg-[#FAF9F4] border border-[#174A32]/10">
                          <div className="font-semibold text-[#101411]">{ev.title}</div>
                          <div className="text-[#4F6156] tabular-nums">{ev.startTime} · {ev.eventType} · {ev.clientName || '—'}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#174A32]/15 p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/12">
                    <h3 className="font-display text-lg text-[#101411]">Upcoming Court Hearings</h3>
                    <button type="button" onClick={() => switchTab('hearings')} className="text-[11px] font-semibold text-[#064D2C] cursor-pointer">All Hearings</button>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {upcomingHearings.length === 0 ? (
                      <p className="text-[#4F6156] py-6 text-center">No upcoming court hearings logged.</p>
                    ) : (
                      upcomingHearings.slice(0, 5).map((h) => (
                        <div key={h.id} className="p-2.5 bg-[#FAF9F4] border border-[#174A32]/10">
                          <div className="font-semibold text-[#101411]">{h.caseTitle}</div>
                          <div className="text-[#4F6156] tabular-nums">{h.hearingDate} · {h.courtName || 'Court TBD'}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="bg-white border border-[#174A32]/15 p-5">
                  <div className="flex items-center justify-between pb-3 border-b border-[#174A32]/12">
                    <h3 className="font-display text-lg text-[#101411]">Recently Updated Cases</h3>
                    <button type="button" onClick={() => switchTab('cases')} className="text-[11px] font-semibold text-[#064D2C] cursor-pointer">Open Cases</button>
                  </div>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {recentCases.length === 0 ? (
                      <p className="text-[#4F6156] py-6 text-center">No case records created yet.</p>
                    ) : (
                      recentCases.map((c) => (
                        <div key={c.id} className="p-2.5 bg-[#FAF9F4] border border-[#174A32]/10 flex justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-[#101411] truncate">{c.caseTitle}</div>
                            <div className="text-[#4F6156]">{c.caseNumber || 'No Case No.'}</div>
                          </div>
                          <span className="font-semibold text-[#08783C] whitespace-nowrap">{c.status}</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'clients' && <ClientsModule />}
          {tab === 'cases' && <CasesModule />}
          {tab === 'diary' && <CalendarDiaryModule initialMode="diary" />}
          {tab === 'calendar' && <CalendarDiaryModule initialMode="calendar" />}
          {tab === 'hearings' && <HearingsModule />}
          {tab === 'courts' && <CourtsJudgesModule />}
          {tab === 'followups' && <FollowUpsModule />}
          {tab === 'ai-drafting' && <AiDraftingStudio />}
          {tab === 'documents' && <DocumentsLibraryModule />}
          {tab === 'blogs' && <BlogsAdminModule />}
          {tab === 'enquiries' && <EnquiriesModule />}
          {tab === 'executives' && <ExecutivesMediaModule />}
          {tab === 'reports' && <ReportsModule />}
          {tab === 'users' && <UsersAuditModule mode="users" />}
          {tab === 'audit' && <UsersAuditModule mode="audit" />}
          {tab === 'settings' && <SettingsModule />}
        </main>
      </div>
    </div>
  );
};
