import React, { useEffect, useState } from 'react';
import { api, authApi } from 'aws-blocks';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import AuthForm from './components/AuthForm';
import { BrandLogo } from './components/Icons';
import TaskManager from './components/TaskManager';
import './styles.css';

export default function App() {
  const [authState, setAuthState] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);
  // Increment this key every time the user signs in so TaskManager remounts
  // and re-fetches tasks fresh — prevents stale task list flashing between sessions.
  const [sessionKey, setSessionKey] = useState(0);

  // Load initial auth state on mount
  useEffect(() => {
    authApi
      .getAuthState()
      .then((state) => setAuthState(state))
      .catch(() => {
        // Server unreachable — treat as signed-out so the UI stays usable
        setAuthState({ state: 'signedOut', actions: [] });
      })
      .finally(() => setLoading(false));
  }, []);

  function handleAuthChange(next: AuthState) {
    setAuthState(next);
    if (next.state === 'signedIn') {
      // New session — give TaskManager a fresh key so it remounts cleanly
      setSessionKey((k) => k + 1);
    }
  }

  async function handleSignOut() {
    const next = await authApi.setAuthState({ action: 'signOut' });
    setAuthState(next);
  }

  if (loading) {
    return (
      <div className="app-splash" aria-busy="true" aria-label="Loading StudyFlow">
        <div className="app-splash-card">
          <BrandLogo size={42} />
          <div className="app-splash-text">
            <strong>StudyFlow</strong>
            <span>Loading your workspace…</span>
          </div>
          <div className="spinner" aria-hidden="true" />
        </div>
      </div>
    );
  }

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

  return <AuthForm authApi={authApi} onAuthChange={handleAuthChange} />;
}
