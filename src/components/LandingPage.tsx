import React from 'react';
import {
  AnalyticsIcon,
  ArrowRightIcon,
  BrandLogo,
  CalendarIcon,
  CheckCircleIcon,
  ClockIcon,
  FlagIcon,
  HeartIcon,
  MicIcon,
  ShieldIcon,
  SparklesIcon,
  TasksIcon,
} from './Icons';

interface Props {
  onGetStarted: () => void;
  onSignIn: () => void;
}

const PARTICLES = [
  { left: '8%', top: '18%', size: 6, delay: '0s', duration: '9s' },
  { left: '18%', top: '72%', size: 4, delay: '1.2s', duration: '11s' },
  { left: '28%', top: '34%', size: 5, delay: '2.5s', duration: '10s' },
  { left: '46%', top: '14%', size: 7, delay: '0.8s', duration: '12s' },
  { left: '62%', top: '65%', size: 5, delay: '1.8s', duration: '8.5s' },
  { left: '76%', top: '24%', size: 6, delay: '3.1s', duration: '11.5s' },
  { left: '88%', top: '52%', size: 4, delay: '0.4s', duration: '9.5s' },
  { left: '92%', top: '82%', size: 6, delay: '2.1s', duration: '10.5s' },
];

export default function LandingPage({ onGetStarted, onSignIn }: Props) {
  function scrollToSection(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <div className="landing-page">
      {/* Animated cosmic backdrop & floating particles */}
      <div className="cosmic-backdrop" aria-hidden="true">
        <div className="aurora-orb aurora-orb--indigo" />
        <div className="aurora-orb aurora-orb--purple" />
        <div className="aurora-orb aurora-orb--cyan" />
        <div className="particle-field">
          {PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="floating-particle"
              style={{
                left: p.left,
                top: p.top,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      </div>

      {/* Top Glass Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <a
            href="#top"
            className="landing-brand"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <div className="logo-glow-wrap">
              <BrandLogo size={36} animated />
            </div>
            <div>
              <span className="landing-brand-name">StudyFlow</span>
              <span className="landing-brand-sub">Smart Student Platform</span>
            </div>
          </a>

          <nav className="landing-links" aria-label="Landing sections">
            <button type="button" className="landing-link" onClick={() => scrollToSection('features')}>
              Tasks
            </button>
            <button type="button" className="landing-link" onClick={() => scrollToSection('progress')}>
              Analytics
            </button>
            <button type="button" className="landing-link" onClick={() => scrollToSection('voice-ai')}>
              Voice AI
            </button>
            <button type="button" className="landing-link" onClick={() => scrollToSection('why-studyflow')}>
              Why StudyFlow
            </button>
          </nav>

          <div className="landing-nav-actions">
            <button type="button" className="btn btn-glass" onClick={onSignIn}>
              Sign In
            </button>
            <button type="button" className="btn btn-neon" onClick={onGetStarted}>
              <span>Get Started</span>
              <ArrowRightIcon size={15} />
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="landing-main">
        {/* Hero Section */}
        <section className="hero-section">
          <div className="hero-grid">
            <div className="hero-copy">
              <div className="hero-eyebrow">
                <SparklesIcon size={14} />
                <span>Next-Generation Student Productivity</span>
              </div>

              <h1 className="hero-title">
                Your Goals. Your Time.{' '}
                <span className="hero-title-gradient">Your Success.</span>
              </h1>

              <p className="hero-subtitle">
                Make every study session count. Organize your tasks, track your progress and achieve more with your intelligent study companion.
              </p>

              <div className="hero-cta-row">
                <button type="button" className="btn btn-neon btn-lg" onClick={onGetStarted}>
                  <span>Get Started</span>
                  <ArrowRightIcon size={16} />
                </button>
                <button type="button" className="btn btn-glass btn-lg" onClick={onSignIn}>
                  Sign In
                </button>
                <button
                  type="button"
                  className="btn btn-outline-glow btn-lg"
                  onClick={() => scrollToSection('features')}
                >
                  Explore Features
                </button>
              </div>

              <div className="hero-trust-row">
                <div className="hero-trust-pill">
                  <CheckCircleIcon size={15} />
                  <span>Priority & Deadline Tracking</span>
                </div>
                <div className="hero-trust-pill">
                  <MicIcon size={15} />
                  <span>Interactive Voice Assistant</span>
                </div>
                <div className="hero-trust-pill">
                  <AnalyticsIcon size={15} />
                  <span>Visual Study Analytics</span>
                </div>
              </div>
            </div>

            {/* Glassmorphism Workspace Preview */}
            <div className="hero-visual" aria-hidden="true">
              <div className="hero-showcase-card">
                <div className="showcase-card-top">
                  <div className="showcase-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <span className="showcase-badge">Live Workspace Preview</span>
                </div>

                <div className="showcase-metrics">
                  <div className="showcase-ring-card">
                    <svg width="68" height="68" viewBox="0 0 68 68">
                      <defs>
                        <linearGradient id="hero-ring" x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0%" stopColor="#38bdf8" />
                          <stop offset="100%" stopColor="#a855f7" />
                        </linearGradient>
                      </defs>
                      <circle cx="34" cy="34" r="26" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="6" />
                      <circle
                        cx="34"
                        cy="34"
                        r="26"
                        fill="none"
                        stroke="url(#hero-ring)"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={163.36}
                        strokeDashoffset={35.9}
                        transform="rotate(-90 34 34)"
                      />
                    </svg>
                    <div>
                      <strong>78%</strong>
                      <span>Weekly Goal</span>
                    </div>
                  </div>

                  <div className="showcase-orb-mini">
                    <div className="showcase-orb-core">
                      <MicIcon size={18} />
                    </div>
                    <div>
                      <strong>Voice Companion</strong>
                      <span>Ready for commands</span>
                    </div>
                  </div>
                </div>

                <div className="showcase-tasks">
                  <div className="showcase-task showcase-task--done">
                    <CheckCircleIcon size={16} />
                    <span>Algorithms Lab — Dynamic Programming</span>
                    <span className="showcase-tag showcase-tag--done">Done</span>
                  </div>
                  <div className="showcase-task">
                    <FlagIcon size={14} />
                    <span>Calculus Problem Set #5</span>
                    <span className="showcase-tag showcase-tag--high">High</span>
                  </div>
                  <div className="showcase-task">
                    <CalendarIcon size={14} />
                    <span>Physics Mid-Term Revision</span>
                    <span className="showcase-tag showcase-tag--due">Tomorrow</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 1: Smart Task Management */}
        <section id="features" className="landing-section">
          <div className="section-header">
            <span className="section-tag">Smart Task Management</span>
            <h2>Organize every assignment with crystal clarity</h2>
            <p>
              Turn overwhelming syllabi into structured, actionable milestones with priorities, deadlines, and instant search.
            </p>
          </div>

          <div className="feature-grid-3">
            <article className="glass-feature-card">
              <div className="feature-icon-box feature-icon-box--cyan">
                <FlagIcon size={20} />
              </div>
              <h3>Smart Priorities</h3>
              <p>
                Tag tasks as High, Medium, or Low priority so critical exams and lab submissions always stay front and center.
              </p>
            </article>

            <article className="glass-feature-card">
              <div className="feature-icon-box feature-icon-box--indigo">
                <CalendarIcon size={20} />
              </div>
              <h3>Deadlines & Overdue Alerts</h3>
              <p>
                Attach target due dates to any task, view them on an interactive monthly calendar, and catch overdue items early.
              </p>
            </article>

            <article className="glass-feature-card">
              <div className="feature-icon-box feature-icon-box--purple">
                <TasksIcon size={20} />
              </div>
              <h3>Card & Table Views</h3>
              <p>
                Switch effortlessly between a tactile card list for quick focus and a structured data table for deep planning.
              </p>
            </article>
          </div>
        </section>

        {/* Section 2: Progress Tracking */}
        <section id="progress" className="landing-section">
          <div className="split-feature-card">
            <div className="split-feature-copy">
              <span className="section-tag">Progress Tracking</span>
              <h2>Visualize your momentum every single day</h2>
              <p>
                Stay motivated with live completion rings, weekly productivity charts, and priority breakdowns powered directly by your real task history.
              </p>
              <ul className="feature-checklist">
                <li>
                  <CheckCircleIcon size={16} />
                  <span>Animated circular completion indicators</span>
                </li>
                <li>
                  <CheckCircleIcon size={16} />
                  <span>7-day created vs. completed productivity chart</span>
                </li>
                <li>
                  <CheckCircleIcon size={16} />
                  <span>Daily goal tracking & deadline health insights</span>
                </li>
              </ul>
            </div>

            <div className="split-feature-visual" aria-hidden="true">
              <div className="mini-chart-card">
                <div className="mini-chart-head">
                  <span>Weekly Completion Trend</span>
                  <span className="mini-chart-pill">+24% this week</span>
                </div>
                <div className="mini-bars">
                  {[42, 65, 54, 82, 74, 92, 86].map((h, i) => (
                    <div key={i} className="mini-bar-col">
                      <div className="mini-bar-track">
                        <div className="mini-bar-fill" style={{ height: `${h}%` }} />
                      </div>
                      <span>{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: AI Voice Assistant */}
        <section id="voice-ai" className="landing-section">
          <div className="split-feature-card split-feature-card--reverse">
            <div className="split-feature-copy">
              <span className="section-tag">AI Voice Assistant</span>
              <h2>Hands-free control with an interactive voice orb</h2>
              <p>
                Use your microphone or text fallback to create tasks, check pending assignments, hear upcoming deadlines, and get instant encouragement through browser speech technology.
              </p>
              <div className="voice-samples">
                <span>&ldquo;Show my pending tasks.&rdquo;</span>
                <span>&ldquo;Create a new task called Java Assignment.&rdquo;</span>
                <span>&ldquo;Read my upcoming deadlines.&rdquo;</span>
              </div>
            </div>

            <div className="split-feature-visual" aria-hidden="true">
              <div className="landing-orb-stage">
                <div className="landing-orb-ring landing-orb-ring--outer" />
                <div className="landing-orb-ring landing-orb-ring--inner" />
                <div className="landing-orb-core">
                  <MicIcon size={28} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Study Productivity */}
        <section id="productivity" className="landing-section">
          <div className="section-header">
            <span className="section-tag">Study Productivity</span>
            <h2>Built for deep focus and rewarding study sessions</h2>
            <p>
              From morning planning to evening wrap-ups with spoken motivational quotes and optional ambient study audio.
            </p>
          </div>

          <div className="feature-grid-2">
            <article className="glass-feature-card glass-feature-card--wide">
              <div className="feature-icon-box feature-icon-box--cyan">
                <ClockIcon size={20} />
              </div>
              <h3>Calendar & Deadline Reminders</h3>
              <p>
                Inspect your entire month at a glance, highlight due dates, and surface important high-priority tasks before deadlines slip.
              </p>
            </article>

            <article className="glass-feature-card glass-feature-card--wide">
              <div className="feature-icon-box feature-icon-box--pink">
                <HeartIcon size={20} />
              </div>
              <h3>Celebratory Session Wrap-Up</h3>
              <p>
                Finish your study block on the Thank You screen featuring customizable voice playback, gentle ambient chords, and real-time audio waveforms.
              </p>
            </article>
          </div>
        </section>

        {/* Section 5: Why Choose StudyFlow? */}
        <section id="why-studyflow" className="landing-section">
          <div className="section-header">
            <span className="section-tag">Why Choose StudyFlow?</span>
            <h2>Crafted for speed, clarity, and real persistence</h2>
          </div>

          <div className="why-grid">
            <div className="why-card">
              <ShieldIcon size={20} />
              <h4>Private User Accounts</h4>
              <p>Every task, priority, deadline, and preference is securely scoped to your authenticated account.</p>
            </div>
            <div className="why-card">
              <SparklesIcon size={20} />
              <h4>Refined Motion & Clarity</h4>
              <p>Glassmorphic aesthetics paired with crisp contrast and full support for reduced-motion preferences.</p>
            </div>
            <div className="why-card">
              <MicIcon size={20} />
              <h4>Voice + Text Flexibility</h4>
              <p>Speak naturally via the Web Speech API or type commands anytime with seamless fallback support.</p>
            </div>
            <div className="why-card">
              <AnalyticsIcon size={20} />
              <h4>Zero Clutter</h4>
              <p>Focused views for Dashboard, Tasks, Calendar, Analytics, and Settings keep you in flow.</p>
            </div>
          </div>

          <div className="final-cta-banner">
            <h2>Ready to transform how you study?</h2>
            <p>Create your account or sign in now to launch your personal StudyFlow workspace.</p>
            <div className="final-cta-buttons">
              <button type="button" className="btn btn-neon btn-lg" onClick={onGetStarted}>
                <span>Get Started Free</span>
                <ArrowRightIcon size={16} />
              </button>
              <button type="button" className="btn btn-glass btn-lg" onClick={onSignIn}>
                Sign In
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="footer-brand">
            <BrandLogo size={30} />
            <div>
              <strong>StudyFlow</strong>
              <span>Your intelligent student productivity companion.</span>
            </div>
          </div>

          <div className="footer-links">
            <button type="button" onClick={() => scrollToSection('features')}>Features</button>
            <button type="button" onClick={() => scrollToSection('progress')}>Analytics</button>
            <button type="button" onClick={() => scrollToSection('voice-ai')}>Voice Assistant</button>
            <button type="button" onClick={onSignIn}>Sign In</button>
            <button type="button" onClick={onGetStarted}>Get Started</button>
          </div>

          <p className="footer-copy">
            &copy; {new Date().getFullYear()} StudyFlow. Built for focused students everywhere.
          </p>
        </div>
      </footer>
    </div>
  );
}
