import React, { useEffect, useState } from 'react';
import { api, authApi } from 'aws-blocks';
import type { AuthState } from '@aws-blocks/bb-auth-basic';
import AuthForm from './components/AuthForm';
import TaskManager from './components/TaskManager';
import './styles.css';

export default function App() {
  const [authState, setAuthState] = useState<AuthState | null>(null);
  const [loading, setLoading] = useState(true);

  // Load initial auth state on mount
  useEffect(() => {
    authApi.getAuthState().then((state) => {
      setAuthState(state);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="app">
        <div className="loading">Loading…</div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>📚 Student Task Manager</h1>
        {authState?.state === 'signedIn' && authState.user && (
          <div className="user-bar">
            <span>Hello, <strong>{authState.user.username}</strong></span>
            <button
              className="btn btn-outline"
              onClick={async () => {
                const next = await authApi.setAuthState({ action: 'signOut' });
                setAuthState(next);
              }}
            >
              Sign out
            </button>
          </div>
        )}
      </header>

      <main className="app-main">
        {authState?.state === 'signedIn' ? (
          <TaskManager api={api} />
        ) : (
          <AuthForm authApi={authApi} onAuthChange={setAuthState} />
        )}
      </main>
    </div>
  );
}
