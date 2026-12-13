import React, { useEffect, useRef, useState } from 'react';
import type { Task, TaskInputOptions, TaskPriority } from '../types';
import {
  formatDeadlineLabel,
  getTodayDateKey,
  isTaskOverdue,
  MOTIVATIONAL_QUOTES,
  parseDeadlineKey,
  toDateKey,
} from '../utils/date';
import { studyAudio } from '../utils/audioEngine';
import {
  AlertCircleIcon,
  MicIcon,
  MicOffIcon,
  PlayIcon,
  SendIcon,
  SparklesIcon,
  StopIcon,
  VolumeIcon,
} from './Icons';

interface Props {
  tasks: Task[];
  voiceEnabled?: boolean;
  soundEffectsEnabled?: boolean;
  preferredVoiceName?: string;
  onCreateTask: (title: string, options?: TaskInputOptions) => Promise<boolean>;
  onDeleteTaskDirect: (id: string) => Promise<boolean>;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  time: string;
}

type OrbState = 'idle' | 'listening' | 'speaking';

interface BrowserSpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

const GREETING_TEXT =
  "Hello! Welcome to StudyFlow. I'm your personal study assistant. How can I help you today?";

const QUICK_COMMANDS = [
  'Show my pending tasks.',
  'How many tasks have I completed?',
  'Create a new task called Java Assignment.',
  'Read my upcoming deadlines.',
  'Give me a motivational quote.',
];

function getNowTime(): string {
  return new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function VoiceAssistantView({
  tasks,
  voiceEnabled = true,
  soundEffectsEnabled = true,
  preferredVoiceName,
  onCreateTask,
  onDeleteTaskDirect,
}: Props) {
  const [orbState, setOrbState] = useState<OrbState>('idle');
  const [textInput, setTextInput] = useState('');
  const [interimText, setInterimText] = useState('');
  const [micError, setMicError] = useState('');
  const [ttsEnabled, setTtsEnabled] = useState(voiceEnabled);
  const [pendingDelete, setPendingDelete] = useState<Task | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'greeting',
      sender: 'assistant',
      text: GREETING_TEXT,
      time: getNowTime(),
    },
  ]);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const speechRecSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition,
    );

  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    setTtsEnabled(voiceEnabled);
  }, [voiceEnabled]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingDelete]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (ttsSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [ttsSupported]);

  function appendMessage(sender: 'assistant' | 'user', text: string) {
    setMessages((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender,
        text,
        time: getNowTime(),
      },
    ]);
  }

  function speakReply(text: string) {
    if (!ttsSupported || !ttsEnabled) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = 1;
    utter.pitch = 1;
    if (preferredVoiceName) {
      const match = window.speechSynthesis.getVoices().find((v) => v.name === preferredVoiceName);
      if (match) utter.voice = match;
    }
    utter.onstart = () => setOrbState('speaking');
    utter.onend = () => setOrbState('idle');
    utter.onerror = () => setOrbState('idle');
    window.speechSynthesis.speak(utter);
  }

  function stopSpeaking() {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    if (orbState === 'speaking') {
      setOrbState('idle');
    }
  }

  async function confirmPendingDelete() {
    if (!pendingDelete) return;
    const target = pendingDelete;
    setPendingDelete(null);
    const ok = await onDeleteTaskDirect(target.id);
    const reply = ok
      ? `Deleted "${target.title}" from your task list.`
      : `Sorry, I couldn't delete "${target.title}". Please try again.`;
    appendMessage('assistant', reply);
    speakReply(reply);
  }

  function cancelPendingDelete() {
    if (!pendingDelete) return;
    const title = pendingDelete.title;
    setPendingDelete(null);
    const reply = `Cancelled deletion of "${title}".`;
    appendMessage('assistant', reply);
    speakReply(reply);
  }

  async function processCommand(rawText: string) {
    const cleaned = rawText.trim();
    if (!cleaned) return;

    appendMessage('user', cleaned);
    const lower = cleaned.toLowerCase();

    if (soundEffectsEnabled) {
      studyAudio.playChime('switch');
    }

    // Handle confirmation response if a destructive action is awaiting approval
    if (pendingDelete) {
      if (/\b(yes|confirm|delete it|proceed|sure|ok)\b/.test(lower)) {
        await confirmPendingDelete();
        return;
      }
      if (/\b(no|cancel|stop|nevermind|keep)\b/.test(lower)) {
        cancelPendingDelete();
        return;
      }
    }

    // 1. Create task command
    const createMatch =
      /(?:create|add|make|new)\s+(?:a\s+)?(?:new\s+)?task(?:\s+(?:called|named|titled))?\s+(.+)/i.exec(
        cleaned,
      );
    if (createMatch && createMatch[1]) {
      let titlePart = createMatch[1].trim().replace(/[.!?]+$/, '');
      let priority: TaskPriority = 'medium';
      let deadline: string | null = null;

      if (/\bhigh priority\b/i.test(titlePart)) {
        priority = 'high';
        titlePart = titlePart.replace(/\bwith\s+high priority\b|\bhigh priority\b/i, '').trim();
      } else if (/\blow priority\b/i.test(titlePart)) {
        priority = 'low';
        titlePart = titlePart.replace(/\bwith\s+low priority\b|\blow priority\b/i, '').trim();
      }

      if (/\bdue today\b/i.test(titlePart)) {
        deadline = getTodayDateKey();
        titlePart = titlePart.replace(/\bdue today\b/i, '').trim();
      } else if (/\bdue tomorrow\b/i.test(titlePart)) {
        const tmr = new Date();
        tmr.setDate(tmr.getDate() + 1);
        deadline = toDateKey(tmr);
        titlePart = titlePart.replace(/\bdue tomorrow\b/i, '').trim();
      }

      titlePart = titlePart.replace(/^["']|["']$/g, '').trim();

      if (!titlePart) {
        const reply = 'Please tell me the title for the new task. For example: "Create a new task called Java Assignment."';
        appendMessage('assistant', reply);
        speakReply(reply);
        return;
      }

      const ok = await onCreateTask(titlePart, { priority, deadline });
      const reply = ok
        ? `Done! I created the ${priority}-priority task "${titlePart}"${deadline ? ` due ${formatDeadlineLabel(deadline).toLowerCase()}` : ''}.`
        : 'I ran into an error creating that task. Please check your connection and try again.';
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 2. Destructive command — always ask for explicit confirmation first
    const deleteMatch = /(?:delete|remove)\s+(?:the\s+)?(?:task\s+)?(.+)/i.exec(cleaned);
    if (deleteMatch && deleteMatch[1]) {
      const query = deleteMatch[1].trim().replace(/[.!?]+$/, '').toLowerCase();
      const target = tasks.find((t) => t.title.toLowerCase().includes(query));
      if (!target) {
        const reply = `I couldn't find any task matching "${deleteMatch[1].trim()}".`;
        appendMessage('assistant', reply);
        speakReply(reply);
        return;
      }
      setPendingDelete(target);
      const reply = `Are you sure you want to delete "${target.title}"? Please confirm below or say "confirm".`;
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 3. Completed tasks
    if (/\b(completed|done|finished)\b/.test(lower)) {
      const done = tasks.filter((t) => t.completed);
      let reply = '';
      if (done.length === 0) {
        reply = `You haven't completed any tasks yet out of ${tasks.length} total tasks. Pick one small task to get started!`;
      } else {
        const preview = done
          .slice(0, 3)
          .map((t) => t.title)
          .join(', ');
        reply = `You have completed ${done.length} out of ${tasks.length} tasks (${Math.round((done.length / Math.max(1, tasks.length)) * 100)}%). Recent completed tasks include: ${preview}.`;
      }
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 4. Deadlines & overdue reminders
    if (/\b(deadline|deadlines|due|overdue|reminder|reminders)\b/.test(lower)) {
      const pending = tasks.filter((t) => !t.completed);
      const overdue = pending.filter((t) => isTaskOverdue(t));
      const upcoming = pending
        .filter((t) => Boolean(parseDeadlineKey(t.deadline)) && !isTaskOverdue(t))
        .sort((a, b) => (parseDeadlineKey(a.deadline) ?? '').localeCompare(parseDeadlineKey(b.deadline) ?? ''));

      let reply = '';
      if (overdue.length === 0 && upcoming.length === 0) {
        reply = 'You have no pending task deadlines scheduled right now.';
      } else {
        const parts: string[] = [];
        if (overdue.length > 0) {
          parts.push(
            `You have ${overdue.length} overdue task${overdue.length !== 1 ? 's' : ''}: ${overdue
              .slice(0, 3)
              .map((t) => `${t.title} (${formatDeadlineLabel(t.deadline)})`)
              .join('; ')}.`,
          );
        }
        if (upcoming.length > 0) {
          parts.push(
            `Upcoming deadlines: ${upcoming
              .slice(0, 3)
              .map((t) => `${t.title} (${formatDeadlineLabel(t.deadline)})`)
              .join('; ')}.`,
          );
        }
        reply = parts.join(' ');
      }
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 5. Pending tasks
    if (/\b(pending|remaining|todo|to do|left|open)\b/.test(lower)) {
      const pending = tasks.filter((t) => !t.completed);
      let reply = '';
      if (pending.length === 0) {
        reply = 'Great news! You have zero pending tasks right now.';
      } else {
        const list = pending
          .slice(0, 5)
          .map((t, i) => `${i + 1}. ${t.title}`)
          .join(' ');
        reply = `You have ${pending.length} pending task${pending.length !== 1 ? 's' : ''}: ${list}${pending.length > 5 ? ` and ${pending.length - 5} more.` : ''}`;
      }
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 6. Task summary
    if (/\b(summary|overview|status|progress|report)\b/.test(lower)) {
      const total = tasks.length;
      const done = tasks.filter((t) => t.completed).length;
      const pending = total - done;
      const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
      const reply = `Here is your StudyFlow summary: You have ${total} total tasks, ${done} completed (${pct}%), and ${pending} pending${overdue > 0 ? `, including ${overdue} overdue` : ''}.`;
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 7. Motivational study quote
    if (/\b(motivat|quote|inspire|encourag)\b/.test(lower)) {
      const quote = MOTIVATIONAL_QUOTES[Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length)];
      const reply = `Here is a study boost for you: "${quote}" Keep pushing forward!`;
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    // 8. Greeting / help fallback
    if (/\b(hello|hi|hey|help)\b/.test(lower)) {
      const reply =
        'Hi! You can ask me to show pending tasks, count completed tasks, read upcoming deadlines, give a motivational quote, or create a task like "Create a new task called Java Assignment."';
      appendMessage('assistant', reply);
      speakReply(reply);
      return;
    }

    const fallback =
      'I did not catch a supported task command. Try asking: "Show my pending tasks", "How many tasks have I completed?", "Read my upcoming deadlines", "Create a new task called Study Physics", or "Give me a motivational quote."';
    appendMessage('assistant', fallback);
    speakReply(fallback);
  }

  function startListening() {
    setMicError('');
    if (!speechRecSupported) {
      setMicError('Speech recognition is not supported in this browser. Please use the text input below.');
      return;
    }

    if (orbState === 'listening' && recognitionRef.current) {
      recognitionRef.current.stop();
      setOrbState('idle');
      return;
    }

    stopSpeaking();

    const SpeechRecCtor =
      (window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      }).SpeechRecognition ||
      (window as unknown as {
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      }).webkitSpeechRecognition;

    if (!SpeechRecCtor) return;

    try {
      const recognition = new SpeechRecCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognitionRef.current = recognition;

      setOrbState('listening');
      setInterimText('');

      if (soundEffectsEnabled) {
        studyAudio.playChime('start');
      }

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalTranscript = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          if (res.isFinal) {
            finalTranscript += res[0].transcript;
          } else {
            interim += res[0].transcript;
          }
        }
        setInterimText(interim);
        if (finalTranscript.trim()) {
          setInterimText('');
          setOrbState('idle');
          void processCommand(finalTranscript);
        }
      };

      recognition.onerror = (event) => {
        setOrbState('idle');
        setInterimText('');
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setMicError('Microphone access was denied. Please allow microphone permission in your browser or use the text input below.');
        } else if (event.error === 'no-speech') {
          setMicError('No speech was detected. Try speaking closer to your microphone or type a command.');
        } else {
          setMicError(`Voice recognition error (${event.error}). You can continue using text commands below.`);
        }
      };

      recognition.onend = () => {
        setInterimText('');
        setOrbState((prev) => (prev === 'listening' ? 'idle' : prev));
      };

      recognition.start();
    } catch {
      setOrbState('idle');
      setMicError('Unable to start microphone input. Please use the text input below.');
    }
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!textInput.trim()) return;
    const msg = textInput;
    setTextInput('');
    void processCommand(msg);
  }

  return (
    <div className="voice-page">
      <div className="voice-layout">
        {/* Left / Center AI Orb Stage */}
        <section className="panel-card voice-orb-card">
          <div className="voice-orb-header">
            <span className={`voice-status-badge voice-status-badge--${orbState}`}>
              <span className="status-dot" aria-hidden="true" />
              {orbState === 'listening'
                ? 'Microphone active — listening…'
                : orbState === 'speaking'
                  ? 'Speaking response…'
                  : 'Assistant ready'}
            </span>

            <button
              type="button"
              className={`btn btn-sm ${ttsEnabled ? 'btn-glass' : 'btn-secondary'}`}
              onClick={() => {
                if (ttsEnabled) stopSpeaking();
                setTtsEnabled((v) => !v);
              }}
            >
              <VolumeIcon size={14} />
              <span>Voice Output: {ttsEnabled ? 'On' : 'Muted'}</span>
            </button>
          </div>

          {/* Glowing AI Orb + Circular Audio Waveform */}
          <div className={`ai-orb-stage ai-orb-stage--${orbState}`}>
            <div className="ai-orb-wave ai-orb-wave--1" aria-hidden="true" />
            <div className="ai-orb-wave ai-orb-wave--2" aria-hidden="true" />
            <div className="ai-orb-wave ai-orb-wave--3" aria-hidden="true" />

            <button
              type="button"
              className="ai-orb-core"
              onClick={startListening}
              aria-label={orbState === 'listening' ? 'Stop listening' : 'Start voice command'}
            >
              {orbState === 'listening' ? <MicIcon size={34} /> : <SparklesIcon size={34} />}
            </button>
          </div>

          {/* Reactive Waveform Bars */}
          <div className={`voice-waveform voice-waveform--${orbState}`} aria-hidden="true">
            {Array.from({ length: 18 }).map((_, i) => (
              <span key={i} className="voice-wave-bar" style={{ animationDelay: `${i * 0.06}s` }} />
            ))}
          </div>

          {interimText && (
            <p className="voice-interim" aria-live="polite">
              &ldquo;{interimText}&rdquo;
            </p>
          )}

          <div className="voice-controls-row">
            <button
              type="button"
              className={`btn ${orbState === 'listening' ? 'btn-danger' : 'btn-neon'}`}
              onClick={startListening}
            >
              {orbState === 'listening' ? (
                <>
                  <MicOffIcon size={16} />
                  <span>Stop Listening</span>
                </>
              ) : (
                <>
                  <MicIcon size={16} />
                  <span>Speak Command</span>
                </>
              )}
            </button>

            <button
              type="button"
              className="btn btn-glass"
              onClick={() => speakReply(GREETING_TEXT)}
              disabled={!ttsSupported || !ttsEnabled}
            >
              <PlayIcon size={14} />
              <span>Play Greeting</span>
            </button>

            {orbState === 'speaking' && (
              <button type="button" className="btn btn-secondary" onClick={stopSpeaking}>
                <StopIcon size={14} />
                <span>Stop</span>
              </button>
            )}
          </div>

          {!speechRecSupported && (
            <div className="voice-notice">
              <AlertCircleIcon size={16} />
              <span>
                Browser speech input is unavailable here. Use the text command input or quick suggestions anytime.
              </span>
            </div>
          )}

          {micError && (
            <div className="form-error" role="alert">
              <AlertCircleIcon size={16} />
              <span>{micError}</span>
            </div>
          )}

          <p className="voice-honesty-note">
            Uses your browser&apos;s Web Speech API and real StudyFlow task data locally — no external AI service required.
          </p>
        </section>

        {/* Right Conversation Panel & Fallback Input */}
        <section className="panel-card voice-chat-card">
          <div className="panel-header">
            <div>
              <h3 className="panel-title">Voice Conversation</h3>
              <p className="panel-subtitle">Real-time transcript and interactive commands</p>
            </div>
          </div>

          <div className="voice-chat-log" aria-live="polite">
            {messages.map((m) => (
              <div key={m.id} className={`chat-bubble chat-bubble--${m.sender}`}>
                <div className="chat-bubble-meta">
                  <span>{m.sender === 'assistant' ? 'StudyFlow Assistant' : 'You'}</span>
                  <span>{m.time}</span>
                </div>
                <p>{m.text}</p>
              </div>
            ))}

            {pendingDelete && (
              <div className="voice-confirm-box" role="alertdialog" aria-label="Confirm task deletion">
                <p>
                  Confirm deleting <strong>&ldquo;{pendingDelete.title}&rdquo;</strong>?
                </p>
                <div className="voice-confirm-actions">
                  <button type="button" className="btn btn-sm btn-danger" onClick={confirmPendingDelete}>
                    Confirm Delete
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={cancelPendingDelete}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="voice-suggestions">
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                className="voice-chip"
                onClick={() => void processCommand(cmd)}
              >
                {cmd}
              </button>
            ))}
          </div>

          <form onSubmit={handleTextSubmit} className="voice-text-form">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type a voice command or question…"
              className="input-control"
              aria-label="Type command for voice assistant"
            />
            <button type="submit" className="btn btn-neon" disabled={!textInput.trim()}>
              <SendIcon size={15} />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
