/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { PlcProvider, usePlc } from './context/PlcContext';
import { AboutPage } from './pages/AboutPage';
import { BlogsPage } from './pages/BlogsPage';
import { ContactPage } from './pages/ContactPage';
import { ExecutiveMembersPage } from './pages/ExecutiveMembersPage';
import { HomePage } from './pages/HomePage';
import { PortalDashboard } from './pages/portal/PortalDashboard';
import { PortalLoginPage } from './pages/portal/PortalLoginPage';
import { ServicesPage } from './pages/ServicesPage';

const RouterView: React.FC = () => {
  const { route, session, navigate } = usePlc();

  useEffect(() => {
    const meta = document.querySelector('meta[name="robots"]');
    if (route.startsWith('/plc-portal')) {
      if (!meta) {
        const m = document.createElement('meta');
        m.name = 'robots';
        m.content = 'noindex, nofollow';
        document.head.appendChild(m);
      } else {
        meta.setAttribute('content', 'noindex, nofollow');
      }
    } else if (meta) {
      meta.remove();
    }
  }, [route]);

  useEffect(() => {
    if ((route === '/plc-portal' || route === '/plc-portal/') && !session) {
      navigate('/plc-portal/login');
    } else if (
      (route === '/plc-portal/dashboard' || route === '/plc-portal/ai-drafting') &&
      !session
    ) {
      navigate('/plc-portal/login');
    }
  }, [navigate, route, session]);

  if (route === '/plc-portal/login') return <PortalLoginPage />;
  if (route === '/plc-portal/ai-drafting') {
    return session ? <PortalDashboard initialTab="ai-drafting" /> : <PortalLoginPage />;
  }
  if (route === '/plc-portal/dashboard' || route === '/plc-portal' || route === '/plc-portal/') {
    return session ? <PortalDashboard initialTab="overview" /> : <PortalLoginPage />;
  }

  if (route === '/about') return <AboutPage />;
  if (route === '/services') return <ServicesPage />;
  if (route === '/executive-members') return <ExecutiveMembersPage />;
  if (route === '/blogs') return <BlogsPage />;
  if (route === '/contact') return <ContactPage />;

  return <HomePage />;
};

export default function App() {
  return (
    <PlcProvider>
      <RouterView />
    </PlcProvider>
  );
}
