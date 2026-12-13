import React, { useEffect, useState } from 'react';
import { api, authApi } from 'aws-blocks';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import AuthForm from './components/AuthForm';
import { BrandLogo } from './components/Icons';
import LandingPage from './components/LandingPage';
import TaskManager from './components/TaskManager';
import './styles.css';

export default function App() {
  const [authState, setAuthState] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);
  const [publicView, setPublicView] = useState<'landing' | 'auth'>('landing');
  const [authMode, setAuthMode] = useState<'signIn' | 'signUp'>('signIn');
  const [sessionKey, setSessionKey] = useState(0);

  // Load initial auth state on mount
  useEffect(() => {
    authApi
      .getAuthState()
      .then((state) => setAuthState(state))
      .catch(() => {
        setAuthState({ state: 'signedOut', actions: [] });
      })
      .finally(() => setLoading(false));
  }, []);

  function handleAuthChange(next: AuthState) {
    setAuthState(next);
    if (next.state === 'signedIn') {
      setSessionKey((k) => k + 1);
    }
  }

  async function handleSignOut() {
    const next = await authApi.setAuthState({ action: 'signOut' });
    setAuthState(next);
    setPublicView('landing');
  }

  if (loading) {
    return (
      <div className="app-splash" aria-busy="true" aria-label="Loading StudyFlow">
        <div className="app-splash-card">
          <BrandLogo size={42} animated />
          <div className="app-splash-text">
            <strong>StudyFlow</strong>
            <span>Preparing your intelligent study workspace…</span>
          </div>
          <div className="spinner" aria-hidden="true" />
        </div>
      </div>
    );
  }

  // Protected authenticated workspace
  if (authState?.state === 'signedIn') {
    return (
      <TaskManager
        key={sessionKey}
        api={api}
        username={authState.user?.username}
        onSignOut={handleSignOut}
      />
    );
  }

  // Public unauthenticated routes: Landing Page or Auth Page
  if (publicView === 'auth') {
    return (
      <AuthForm
        authApi={authApi}
        initialMode={authMode}
        onAuthChange={handleAuthChange}
        onBackToHome={() => setPublicView('landing')}
      />
    );
  }

  return (
    <LandingPage
      onGetStarted={() => {
        setAuthMode('signUp');
        setPublicView('auth');
      }}
      onSignIn={() => {
        setAuthMode('signIn');
        setPublicView('auth');
      }}
    />
  );
}
