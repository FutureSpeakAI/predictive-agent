/**
 * predictive-agent — Basic Usage Example
 *
 * Shows how to wire the Predictor to your app's context layer.
 * Run: npx ts-node examples/basic-usage.ts
 */

import {
  Predictor,
  ContextProvider,
  ContextSnapshot,
  SuggestionHandler,
  DataProviders,
  PredictionSuggestion,
} from '../src';

// ── 1. Implement ContextProvider ──────────────────────────────────────
// You provide the real-time signals; the predictor decides what to say.

class MyContextProvider implements ContextProvider {
  private sessionStart = Date.now();
  private startedToday = true;

  getContext(): ContextSnapshot {
    const now = new Date();
    return {
      hour: now.getHours(),
      dayOfWeek: now.getDay(),
      activeWindow: 'Visual Studio Code - my-project',
      idleSec: Math.floor((Date.now() - this.sessionStart) / 1000) % 300,
      isFirstSessionToday: this.consumeFirstSession(),
      pendingTaskCount: 3,
      sustainedStress: false,
      recentMoodPositive: false,
    };
  }

  private consumeFirstSession(): boolean {
    if (this.startedToday) {
      this.startedToday = false;
      return true;
    }
    return false;
  }
}

// ── 2. Define your suggestion handler ─────────────────────────────────
// This is where suggestions reach your UI — toast, notification, TTS, etc.

const onSuggestion: SuggestionHandler = (suggestion: PredictionSuggestion) => {
  console.log(`\n🔮 [${suggestion.type}] (confidence: ${suggestion.confidence})`);
  console.log(`   "${suggestion.message}"\n`);
};

// ── 3. Optional: wire up data providers ───────────────────────────────
// Feed the predictor with memory patterns and tasks for richer suggestions.

const dataProviders: DataProviders = {
  getPatterns: () => [
    { observation: 'You tend to have your best focus around 10 AM', occurrences: 5 },
    { observation: 'You usually check GitHub first thing', occurrences: 3 },
  ],

  getUpcomingTasks: () => [
    {
      description: 'Team standup',
      triggerTime: Date.now() + 45 * 60_000, // 45 minutes from now
    },
  ],
};

// ── 4. Create and start the predictor ─────────────────────────────────

const predictor = new Predictor(
  new MyContextProvider(),
  onSuggestion,
  dataProviders,
  {
    pollIntervalMs: 5_000,       // Demo: poll every 5s (default: 30s)
    cooldownMs: 10_000,          // Demo: 10s cooldown (default: 5min)
    minConfidence: 0.4,          // Lower threshold for demo
  },
);

console.log('Predictive Agent started — watching for context signals...');
console.log('Press Ctrl+C to stop.\n');

predictor.start();

// ── 5. Manual poll (for testing without waiting) ──────────────────────

(async () => {
  const suggestion = await predictor.pollOnce();
  if (suggestion) {
    console.log('Manual poll result:', suggestion.type);
  } else {
    console.log('Manual poll: no suggestion (cooldown or below threshold)');
  }
})();

// Graceful shutdown
process.on('SIGINT', () => {
  predictor.stop();
  console.log('\nPredictor stopped.');
  process.exit(0);
});
