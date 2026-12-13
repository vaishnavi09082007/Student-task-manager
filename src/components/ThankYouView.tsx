import React, { useEffect, useRef, useState } from 'react';
import { MOTIVATIONAL_QUOTES } from '../utils/date';
import { studyAudio } from '../utils/audioEngine';
import {
  ChevronLeftIcon,
  HeartIcon,
  MusicIcon,
  PauseIcon,
  PlayIcon,
  RefreshIcon,
  SparklesIcon,
  StopIcon,
  VolumeIcon,
} from './Icons';

interface Props {
  completedCount: number;
  totalCount: number;
  initialVoiceName?: string;
  initialAmbientEnabled?: boolean;
  initialSfxEnabled?: boolean;
  onBackToDashboard: () => void;
}

const STAR_COORDS = [
  { left: '7%', top: '12%', delay: '0s', size: 3 },
  { left: '16%', top: '38%', delay: '0.7s', size: 4 },
  { left: '25%', top: '76%', delay: '1.3s', size: 3 },
  { left: '38%', top: '18%', delay: '0.4s', size: 5 },
  { left: '54%', top: '10%', delay: '1.9s', size: 3 },
  { left: '68%', top: '28%', delay: '0.9s', size: 4 },
  { left: '80%', top: '15%', delay: '2.2s', size: 3 },
  { left: '89%', top: '44%', delay: '1.1s', size: 5 },
  { left: '76%', top: '80%', delay: '0.3s', size: 4 },
  { left: '14%', top: '86%', delay: '1.6s', size: 4 },
];

export default function ThankYouView({
  completedCount,
  totalCount,
  initialVoiceName = '',
  initialAmbientEnabled = false,
  initialSfxEnabled = true,
  onBackToDashboard,
}: Props) {
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [playbackState, setPlaybackState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoice, setSelectedVoice] = useState(initialVoiceName);
  const [rate, setRate] = useState(0.98);
  const [voiceVolume, setVoiceVolume] = useState(0.9);

  // Mixed audio controls (never autoplay without user interaction)
  const [ambientOn, setAmbientOn] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(0.32);
  const [sfxOn, setSfxOn] = useState(initialSfxEnabled);
  const [sfxVolume, setSfxVolume] = useState(0.45);
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 28 }, () => 0.16));

  const animFrameRef = useRef<number | null>(null);
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const activeQuote = MOTIVATIONAL_QUOTES[quoteIdx];

  useEffect(() => {
    studyAudio.setAmbientVolume(ambientVolume);
    studyAudio.setSfxEnabled(sfxOn);
    studyAudio.setSfxVolume(sfxVolume);
  }, [ambientVolume, sfxOn, sfxVolume]);

  useEffect(() => {
    if (!speechSupported) return;

    function loadVoices() {
      const list = window.speechSynthesis.getVoices();
      setVoices(list);
      if (!selectedVoice && list.length > 0) {
        const preferred = list.find((v) => v.lang.startsWith('en')) ?? list[0];
        setSelectedVoice(preferred.name);
      }
    }

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [speechSupported, selectedVoice]);

  // Synchronized glowing waveform loop
  useEffect(() => {
    let phase = 0;
    function tick() {
      phase += 0.14;
      const audioLevels = studyAudio.getWaveformBars(28);
      const isSpeaking = playbackState === 'playing';
      const isAmbient = ambientOn;

      const nextBars = audioLevels.map((lvl, idx) => {
        if (isSpeaking || isAmbient) {
          const speechWave = isSpeaking
            ? 0.32 + 0.42 * Math.abs(Math.sin(phase + idx * 0.45)) * Math.abs(Math.cos(phase * 0.6 + idx * 0.2))
            : 0;
          const combined = Math.max(lvl * 0.95, speechWave, isAmbient ? 0.18 + 0.14 * Math.sin(phase * 0.5 + idx * 0.3) : 0.12);
          return Math.min(1, Math.max(0.12, combined));
        }
        return 0.14 + 0.05 * Math.sin(phase * 0.3 + idx * 0.35);
      });

      setBars(nextBars);
      animFrameRef.current = window.requestAnimationFrame(tick);
    }

    animFrameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (animFrameRef.current !== null) {
        window.cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [playbackState, ambientOn]);

  // Clean up speech & ambient audio on leave
  useEffect(() => {
    return () => {
      if (speechSupported) {
        window.speechSynthesis.cancel();
      }
      studyAudio.stopAmbient();
    };
  }, [speechSupported]);

  function speakQuote(indexToSpeak: number) {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();

    const text = MOTIVATIONAL_QUOTES[indexToSpeak];
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = rate;
    utter.volume = voiceVolume;

    const match = voices.find((v) => v.name === selectedVoice);
    if (match) utter.voice = match;

    utter.onstart = () => setPlaybackState('playing');
    utter.onpause = () => setPlaybackState('paused');
    utter.onresume = () => setPlaybackState('playing');
    utter.onend = () => {
      setPlaybackState('idle');
      if (sfxOn) studyAudio.playChime('complete');
    };
    utter.onerror = () => setPlaybackState('idle');

    if (sfxOn) studyAudio.playChime('start');
    if (initialAmbientEnabled && !ambientOn) {
      // Only start ambient on explicit Play interaction if user had enabled it in Settings
      studyAudio.startAmbient();
      setAmbientOn(true);
    }

    setPlaybackState('playing');
    window.speechSynthesis.speak(utter);
  }

  function handlePlayOrResume() {
    if (!speechSupported) return;
    if (playbackState === 'paused') {
      window.speechSynthesis.resume();
      setPlaybackState('playing');
      return;
    }
    speakQuote(quoteIdx);
  }

  function handlePause() {
    if (!speechSupported || playbackState !== 'playing') return;
    window.speechSynthesis.pause();
    setPlaybackState('paused');
  }

  function handleStop() {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    setPlaybackState('idle');
  }

  function handleNextQuote() {
    const nextIdx = (quoteIdx + 1) % MOTIVATIONAL_QUOTES.length;
    setQuoteIdx(nextIdx);
    if (sfxOn) studyAudio.playChime('switch');
    if (playbackState === 'playing') {
      speakQuote(nextIdx);
    }
  }

  function toggleAmbientMusic() {
    if (ambientOn) {
      studyAudio.stopAmbient();
      setAmbientOn(false);
    } else {
      studyAudio.setAmbientVolume(ambientVolume);
      studyAudio.startAmbient();
      setAmbientOn(true);
    }
  }

  return (
    <div className="thankyou-stage">
      {/* Glowing stars & floating particles */}
      <div className="thankyou-stars" aria-hidden="true">
        {STAR_COORDS.map((s, i) => (
          <span
            key={i}
            className="thankyou-star"
            style={{
              left: s.left,
              top: s.top,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
            }}
          />
        ))}
      </div>

      <div className="thankyou-content">
        <div className="thankyou-top-bar">
          <button type="button" className="btn btn-glass" onClick={onBackToDashboard}>
            <ChevronLeftIcon size={16} />
            <span>Back to Dashboard</span>
          </button>

          <span className="thankyou-session-badge">
            <HeartIcon size={14} />
            <span>
              {totalCount > 0
                ? `${completedCount} of ${totalCount} tasks completed`
                : 'Study session wrap-up'}
            </span>
          </span>
        </div>

        <header className="thankyou-hero">
          <div className="thankyou-eyebrow">
            <SparklesIcon size={14} />
            <span>Session Reflection & Motivation</span>
          </div>
          <h2 className="thankyou-title">Thank You for Choosing StudyFlow!</h2>
          <p className="thankyou-subtitle">
            Every small step brings you closer to your dreams. Keep learning, keep growing and never stop believing in yourself.
          </p>
        </header>

        {/* Active Quote & Glowing Audio Waveform */}
        <section className={`thankyou-quote-card${playbackState === 'playing' ? ' thankyou-quote-card--speaking' : ''}`}>
          <div className="thankyou-waveform" aria-hidden="true">
            {bars.map((h, i) => (
              <span
                key={i}
                className="thankyou-wave-bar"
                style={{ height: `${Math.round(h * 100)}%` }}
              />
            ))}
          </div>

          <blockquote className="thankyou-quote-text" aria-live="polite">
            &ldquo;{activeQuote}&rdquo;
          </blockquote>

          <div className="quote-dots" role="tablist" aria-label="Select motivational quote">
            {MOTIVATIONAL_QUOTES.map((q, idx) => (
              <button
                key={q}
                type="button"
                role="tab"
                aria-selected={idx === quoteIdx}
                className={`quote-dot-btn${idx === quoteIdx ? ' quote-dot-btn--active' : ''}`}
                onClick={() => {
                  setQuoteIdx(idx);
                  if (sfxOn) studyAudio.playChime('switch');
                  if (playbackState === 'playing') speakQuote(idx);
                }}
                aria-label={`Quote ${idx + 1}`}
              />
            ))}
          </div>

          {/* Voice Playback Controls */}
          <div className="thankyou-transport">
            {playbackState !== 'playing' ? (
              <button
                type="button"
                className="btn btn-neon"
                onClick={handlePlayOrResume}
                disabled={!speechSupported}
              >
                <PlayIcon size={15} />
                <span>{playbackState === 'paused' ? 'Resume Voice' : 'Play Voice Message'}</span>
              </button>
            ) : (
              <button type="button" className="btn btn-glass" onClick={handlePause}>
                <PauseIcon size={15} />
                <span>Pause</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleStop}
              disabled={playbackState === 'idle'}
            >
              <StopIcon size={14} />
              <span>Stop</span>
            </button>

            <button type="button" className="btn btn-glass" onClick={handleNextQuote}>
              <RefreshIcon size={15} />
              <span>Next Quote</span>
            </button>
          </div>
        </section>

        {/* Mixed Audio Controls Panel */}
        <section className="thankyou-mixer-grid" aria-label="Voice and mixed audio controls">
          <div className="mixer-card">
            <div className="mixer-card-head">
              <VolumeIcon size={17} />
              <h4>Voice Settings</h4>
            </div>

            <div className="form-group">
              <label htmlFor="thankyou-voice-select">System Voice</label>
              <select
                id="thankyou-voice-select"
                className="select-control select-control--full"
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                disabled={!speechSupported || voices.length === 0}
              >
                {voices.length === 0 ? (
                  <option value="">Default system voice</option>
                ) : (
                  voices.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name} ({v.lang})
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="slider-group">
              <div className="slider-head">
                <label htmlFor="voice-rate">Speaking Speed</label>
                <span>{rate.toFixed(2)}x</span>
              </div>
              <input
                id="voice-rate"
                type="range"
                min="0.7"
                max="1.4"
                step="0.05"
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
              />
            </div>

            <div className="slider-group">
              <div className="slider-head">
                <label htmlFor="voice-vol">Voice Volume</label>
                <span>{Math.round(voiceVolume * 100)}%</span>
              </div>
              <input
                id="voice-vol"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={voiceVolume}
                onChange={(e) => setVoiceVolume(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="mixer-card">
            <div className="mixer-card-head">
              <MusicIcon size={17} />
              <h4>Ambient Music &amp; Chimes</h4>
            </div>

            <div className="mixer-toggle-row">
              <div>
                <strong>Ambient Study Pad</strong>
                <span>Original synthesized soft chord layer</span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${ambientOn ? 'btn-neon' : 'btn-secondary'}`}
                onClick={toggleAmbientMusic}
                aria-pressed={ambientOn}
              >
                {ambientOn ? 'Playing' : 'Off'}
              </button>
            </div>

            <div className="slider-group">
              <div className="slider-head">
                <label htmlFor="ambient-vol">Ambient Music Volume</label>
                <span>{Math.round(ambientVolume * 100)}%</span>
              </div>
              <input
                id="ambient-vol"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={ambientVolume}
                onChange={(e) => setAmbientVolume(Number(e.target.value))}
              />
            </div>

            <div className="mixer-toggle-row">
              <div>
                <strong>Gentle Chime Effects</strong>
                <span>Subtle chimes on playback &amp; quote change</span>
              </div>
              <button
                type="button"
                className={`btn btn-sm ${sfxOn ? 'btn-neon' : 'btn-secondary'}`}
                onClick={() => setSfxOn((v) => !v)}
                aria-pressed={sfxOn}
              >
                {sfxOn ? 'Enabled' : 'Muted'}
              </button>
            </div>

            <div className="slider-group">
              <div className="slider-head">
                <label htmlFor="sfx-vol">Sound Effects Volume</label>
                <span>{Math.round(sfxVolume * 100)}%</span>
              </div>
              <input
                id="sfx-vol"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={sfxVolume}
                onChange={(e) => setSfxVolume(Number(e.target.value))}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
