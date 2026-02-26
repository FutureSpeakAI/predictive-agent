/**
 * Predictive Intelligence Engine — Polls context signals and generates
 * proactive suggestions for AI agents.
 *
 * Instead of waiting for the user to ask, the predictor monitors time,
 * activity, idle duration, tasks, and mood — then surfaces the right
 * suggestion at the right moment: morning briefings, app-context awareness,
 * emotional check-ins, celebrations, and reflective observations.
 *
 * @module predictive-agent
 * @see https://github.com/FutureSpeakAI/predictive-agent
 */

// ── Types ────────────────────────────────────────────────────────────

export interface PredictionSuggestion {
  /** Category of the suggestion */
  type: 'morning_briefing' | 'app_context' | 'idle_prompt' | 'task_reminder' | 'emotional_checkin' | 'celebration' | 'reflection';

  /** Natural-language message to surface to the user */
  message: string;

  /** Confidence score (0-1). Only suggestions >= minConfidence are emitted. */
  confidence: number;
}

export interface ContextSnapshot {
  /** Current hour (0-23) */
  hour: number;

  /** Day of week (0=Sunday) */
  dayOfWeek: number;

  /** Currently active window/app title */
  activeWindow: string;

  /** Seconds since last user interaction */
  idleSec: number;

  /** Whether this is the first session today */
  isFirstSessionToday: boolean;

  /** Number of pending tasks/reminders */
  pendingTaskCount: number;

  /** Whether mood has been stressed/frustrated for multiple entries */
  sustainedStress: boolean;

  /** Whether mood recently shifted to positive/excited */
  recentMoodPositive: boolean;
}

/**
 * Context provider — you implement this to feed the predictor with
 * your app's current state. Called every poll interval.
 */
export interface ContextProvider {
  /**
   * Gather the current context snapshot.
   * The predictor calls this on every poll cycle.
   */
  getContext(): Promise<ContextSnapshot> | ContextSnapshot;
}

/**
 * Callback for when a suggestion is generated.
 * Wire this to your UI notification system.
 */
export type SuggestionHandler = (suggestion: PredictionSuggestion) => void;

/**
 * Optional data providers for enriching suggestions with memory and tasks.
 */
export interface DataProviders {
  /** Get medium-term observations/patterns sorted by relevance */
  getPatterns?: () => Array<{ observation: string; occurrences: number }>;

  /** Get tasks with upcoming trigger times */
  getUpcomingTasks?: () => Array<{ description: string; triggerTime: number }>;
}

export interface PredictorConfig {
  /** How often to poll for context (ms). Default: 30000 (30s) */
  pollIntervalMs?: number;

  /** Minimum time between suggestions (ms). Default: 300000 (5min) */
  cooldownMs?: number;

  /** Minimum confidence to emit a suggestion. Default: 0.5 */
  minConfidence?: number;
}

// ── Constants ────────────────────────────────────────────────────────

const DEFAULT_POLL_INTERVAL = 30_000;
const DEFAULT_COOLDOWN = 5 * 60_000;
const DEFAULT_MIN_CONFIDENCE = 0.5;

// ── Morning Greetings ────────────────────────────────────────────────

const MORNING_GREETINGS = [
  'Hey, good morning.',
  'Morning!',
  'Hey there. New day.',
];

const STRESS_CHECKINS = [
  'Hey — things have been pretty intense lately. How are you actually doing?',
  'I\'ve noticed things have been stressful. Just checking in — genuinely.',
  'You\'ve been pushing through a lot. How are you holding up?',
];

const CELEBRATIONS = [
  'That felt like a win. Nice.',
  'There\'s a shift in your energy. Something clicked, didn\'t it?',
  'You sound good right now. I like it.',
];

// ── Predictor Class ──────────────────────────────────────────────────

/**
 * Predictive intelligence engine that monitors context and generates
 * proactive suggestions.
 *
 * ```typescript
 * const predictor = new Predictor(
 *   myContextProvider,
 *   (suggestion) => showNotification(suggestion.message),
 *   { getPatterns: () => memoryManager.getMediumTerm() },
 * );
 * predictor.start();
 * ```
 */
export class Predictor {
  private contextProvider: ContextProvider;
  private onSuggestion: SuggestionHandler;
  private dataProviders: DataProviders;
  private config: Required<PredictorConfig>;

  private interval: ReturnType<typeof setInterval> | null = null;
  private lastSuggestionTime = 0;
  private lastActiveWindow = '';
  private todayFlag = '';

  constructor(
    contextProvider: ContextProvider,
    onSuggestion: SuggestionHandler,
    dataProviders: DataProviders = {},
    config: PredictorConfig = {},
  ) {
    this.contextProvider = contextProvider;
    this.onSuggestion = onSuggestion;
    this.dataProviders = dataProviders;
    this.config = {
      pollIntervalMs: config.pollIntervalMs ?? DEFAULT_POLL_INTERVAL,
      cooldownMs: config.cooldownMs ?? DEFAULT_COOLDOWN,
      minConfidence: config.minConfidence ?? DEFAULT_MIN_CONFIDENCE,
    };
  }

  /**
   * Start the polling loop.
   */
  start(): void {
    if (this.interval) return;
    this.interval = setInterval(() => this.poll(), this.config.pollIntervalMs);
  }

  /**
   * Stop the polling loop.
   */
  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  /**
   * Manually trigger a single poll cycle (useful for testing).
   */
  async pollOnce(): Promise<PredictionSuggestion | null> {
    return this.poll();
  }

  /**
   * Reset the today flag (for testing or manual override).
   */
  resetTodayFlag(): void {
    this.todayFlag = '';
  }

  private async poll(): Promise<PredictionSuggestion | null> {
    // Respect cooldown
    if (Date.now() - this.lastSuggestionTime < this.config.cooldownMs) return null;

    try {
      const ctx = await this.contextProvider.getContext();
      const suggestion = this.evaluate(ctx);

      if (suggestion && suggestion.confidence >= this.config.minConfidence) {
        this.lastSuggestionTime = Date.now();
        this.onSuggestion(suggestion);
        return suggestion;
      }
    } catch {
      // Silent — predictor failing should never crash the app
    }

    return null;
  }

  private evaluate(ctx: ContextSnapshot): PredictionSuggestion | null {
    // ── Morning briefing (first session, morning hours) ──────────
    if (ctx.isFirstSessionToday && ctx.hour >= 6 && ctx.hour <= 11) {
      this.todayFlag = new Date().toISOString().slice(0, 10);

      const parts: string[] = [pickRandom(MORNING_GREETINGS)];

      // Enrich with patterns from memory
      const patterns = this.dataProviders.getPatterns?.() ?? [];
      const topPattern = patterns.sort((a, b) => b.occurrences - a.occurrences)[0];

      if (ctx.pendingTaskCount > 0 && topPattern) {
        parts.push(`You've got ${ctx.pendingTaskCount} thing${ctx.pendingTaskCount > 1 ? 's' : ''} on the schedule today. Also — ${topPattern.observation.toLowerCase()}.`);
      } else if (ctx.pendingTaskCount > 0) {
        parts.push(`You've got ${ctx.pendingTaskCount} thing${ctx.pendingTaskCount > 1 ? 's' : ''} queued up today.`);
      } else if (topPattern) {
        parts.push(`Something I was thinking about — ${topPattern.observation.toLowerCase()}.`);
      } else {
        parts.push('Blank slate today. What are you feeling?');
      }

      return { type: 'morning_briefing', message: parts.join(' '), confidence: 0.8 };
    }

    // Mark today's session even if not morning
    if (ctx.isFirstSessionToday) {
      this.todayFlag = new Date().toISOString().slice(0, 10);
    }

    // ── App context (VS Code detected) ───────────────────────────
    const win = ctx.activeWindow.toLowerCase();
    if (win.includes('visual studio code') || win.includes('code -') || win.includes('vscode')) {
      if (!this.lastActiveWindow.toLowerCase().includes('code')) {
        this.lastActiveWindow = ctx.activeWindow;

        const titleParts = ctx.activeWindow.split(' - ');
        const projectName = titleParts.length >= 2 ? titleParts[titleParts.length - 2].trim() : '';

        return {
          type: 'app_context',
          message: projectName
            ? `I see you've opened ${projectName} in VS Code. Want to pick up where we left off, or need any help?`
            : `Looks like you're diving into some code. Shall I help with anything?`,
          confidence: 0.55,
        };
      }
    }
    this.lastActiveWindow = ctx.activeWindow;

    // ── Task reminder (upcoming in next hour) ────────────────────
    if (ctx.pendingTaskCount > 0 && ctx.idleSec > 60) {
      const upcoming = this.dataProviders.getUpcomingTasks?.() ?? [];
      const soonTasks = upcoming.filter((t) => {
        const diff = t.triggerTime - Date.now();
        return diff > 0 && diff < 60 * 60_000;
      });

      if (soonTasks.length > 0) {
        const next = soonTasks[0];
        const mins = Math.round((next.triggerTime - Date.now()) / 60_000);
        return {
          type: 'task_reminder',
          message: `Just a heads-up — you have a reminder in about ${mins} minute${mins !== 1 ? 's' : ''}: "${next.description}".`,
          confidence: 0.6,
        };
      }
    }

    // ── Emotional check-in (sustained stress) ────────────────────
    if (ctx.sustainedStress && ctx.idleSec > 30) {
      return {
        type: 'emotional_checkin',
        message: pickRandom(STRESS_CHECKINS),
        confidence: 0.65,
      };
    }

    // ── Celebration (positive mood shift) ────────────────────────
    if (ctx.recentMoodPositive && ctx.idleSec > 15 && ctx.idleSec < 60) {
      return {
        type: 'celebration',
        message: pickRandom(CELEBRATIONS),
        confidence: 0.5,
      };
    }

    // ── Idle reflection (2-5 min idle, share a thought) ──────────
    if (ctx.idleSec > 120 && ctx.idleSec < 300) {
      const patterns = this.dataProviders.getPatterns?.() ?? [];
      const recurring = patterns.filter((p) => p.occurrences >= 2);
      const randomPattern = recurring.length > 0 ? pickRandom(recurring) : null;

      if (randomPattern) {
        return {
          type: 'reflection',
          message: `I was just thinking about something — ${randomPattern.observation.toLowerCase()}. Funny how patterns emerge when you pay attention.`,
          confidence: 0.5,
        };
      }

      if (ctx.pendingTaskCount > 0) {
        return {
          type: 'idle_prompt',
          message: `You've got ${ctx.pendingTaskCount} thing${ctx.pendingTaskCount > 1 ? 's' : ''} queued up whenever you're ready. No rush.`,
          confidence: 0.45,
        };
      }
    }

    return null;
  }
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
