import React, { useEffect, useState } from 'react';
import type { UserPreferences } from '../types';
import { CheckCircleIcon, SettingsIcon, SparklesIcon, VolumeIcon } from './Icons';

interface Props {
  preferences: UserPreferences;
  saving: boolean;
  onSavePreferences: (prefs: UserPreferences) => Promise<boolean>;
}

export default function SettingsView({ preferences, saving, onSavePreferences }: Props) {
  const [dailyGoal, setDailyGoal] = useState(preferences.dailyGoal ?? 5);
  const [focusMinutes, setFocusMinutes] = useState(preferences.studyFocusMinutes ?? 25);
  const [reducedMotion, setReducedMotion] = useState(Boolean(preferences.reducedMotion));
  const [voiceEnabled, setVoiceEnabled] = useState(preferences.voiceEnabled ?? true);
  const [ambientSoundEnabled, setAmbientSoundEnabled] = useState(
    Boolean(preferences.ambientSoundEnabled),
  );
  const [soundEffectsEnabled, setSoundEffectsEnabled] = useState(
    preferences.soundEffectsEnabled ?? true,
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDailyGoal(preferences.dailyGoal ?? 5);
    setFocusMinutes(preferences.studyFocusMinutes ?? 25);
    setReducedMotion(Boolean(preferences.reducedMotion));
    setVoiceEnabled(preferences.voiceEnabled ?? true);
    setAmbientSoundEnabled(Boolean(preferences.ambientSoundEnabled));
    setSoundEffectsEnabled(preferences.soundEffectsEnabled ?? true);
  }, [preferences]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavedNotice(false);
    const ok = await onSavePreferences({
      ...preferences,
      dailyGoal: Math.max(1, Math.min(30, Number(dailyGoal) || 5)),
      studyFocusMinutes: Math.max(5, Math.min(120, Number(focusMinutes) || 25)),
      reducedMotion,
      voiceEnabled,
      ambientSoundEnabled,
      soundEffectsEnabled,
    });
    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    }
  }

  return (
    <div className="settings-page">
      <form onSubmit={handleSubmit} className="settings-grid">
        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Study Goals &amp; Visual Comfort</h3>
              <p className="panel-subtitle">Persisted directly to your StudyFlow account</p>
            </div>
            <span className="stat-icon stat-icon--indigo">
              <SettingsIcon size={18} />
            </span>
          </div>

          <div className="settings-fields">
            <div className="form-group">
              <label htmlFor="setting-daily-goal">Daily Task Goal</label>
              <input
                id="setting-daily-goal"
                type="number"
                min={1}
                max={30}
                className="input-control"
                value={dailyGoal}
                onChange={(e) => setDailyGoal(Number(e.target.value))}
              />
              <span className="setting-helper">Used in Analytics &amp; Dashboard goal tracking.</span>
            </div>

            <div className="form-group">
              <label htmlFor="setting-focus-mins">Preferred Study Block (minutes)</label>
              <input
                id="setting-focus-mins"
                type="number"
                min={5}
                max={120}
                step={5}
                className="input-control"
                value={focusMinutes}
                onChange={(e) => setFocusMinutes(Number(e.target.value))}
              />
            </div>

            <label className="toggle-row">
              <div>
                <strong>Reduce Visual Animations</strong>
                <span>Minimizes background motion and parallax glow effects.</span>
              </div>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="toggle-checkbox"
              />
            </label>
          </div>
        </section>

        <section className="panel-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Voice &amp; Audio Preferences</h3>
              <p className="panel-subtitle">Defaults for Voice Assistant and Session Wrap-Up</p>
            </div>
            <span className="stat-icon stat-icon--amber">
              <VolumeIcon size={18} />
            </span>
          </div>

          <div className="settings-fields">
            <label className="toggle-row">
              <div>
                <strong>Spoken Voice Responses</strong>
                <span>Allow Voice Assistant to read replies aloud via speech synthesis.</span>
              </div>
              <input
                type="checkbox"
                checked={voiceEnabled}
                onChange={(e) => setVoiceEnabled(e.target.checked)}
                className="toggle-checkbox"
              />
            </label>

            <label className="toggle-row">
              <div>
                <strong>Gentle Sound Effects</strong>
                <span>Play soft harmonic chimes on voice interactions and completions.</span>
              </div>
              <input
                type="checkbox"
                checked={soundEffectsEnabled}
                onChange={(e) => setSoundEffectsEnabled(e.target.checked)}
                className="toggle-checkbox"
              />
            </label>

            <label className="toggle-row">
              <div>
                <strong>Start Ambient Pad on Play</strong>
                <span>Layer soft ambient synth chords when playing quotes on the Thank You page.</span>
              </div>
              <input
                type="checkbox"
                checked={ambientSoundEnabled}
                onChange={(e) => setAmbientSoundEnabled(e.target.checked)}
                className="toggle-checkbox"
              />
            </label>
          </div>
        </section>

        <div className="settings-save-bar">
          {savedNotice && (
            <span className="form-success" role="status">
              <CheckCircleIcon size={16} />
              <span>Preferences saved to your account.</span>
            </span>
          )}
          <button type="submit" className="btn btn-neon" disabled={saving}>
            {saving ? (
              <>
                <span className="spinner spinner--sm" aria-hidden="true" />
                Saving…
              </>
            ) : (
              <>
                <SparklesIcon size={15} />
                <span>Save Settings</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
