> **This project now lives on in [Agent-Friday](https://github.com/FutureSpeakAI/Agent-Friday), archived 2026-10-11.**

# predictive-agent

> Proactive suggestion engine for AI agents — context-aware morning briefings, emotional check-ins, and idle reflections.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

Most AI agents wait for the user to ask. **predictive-agent** flips that: it continuously monitors context signals — time of day, activity, idle duration, mood, tasks — and surfaces natural-language suggestions at exactly the right moment.

The result is an agent that *initiates*: a morning briefing when you sit down, a stress check-in when things have been tough, a gentle nudge about an upcoming task, or an idle reflection drawn from memory patterns.

**Zero dependencies. Framework-agnostic. Bring your own context.**

---

## Origin

Extracted from [Agent Friday](https://github.com/FutureSpeakAI/Agent-Friday) — the world's most trustworthy AI assistant, by **FutureSpeak.AI**. The predictive intelligence system is one of several novel subsystems that power Agent Friday's proactive personality. This library packages the core prediction engine as a standalone, framework-agnostic module that any AI agent can use.

---

## Install

```bash
npm install predictive-agent
```

---

## Quick Start

```typescript
import { Predictor, ContextProvider, ContextSnapshot } from 'predictive-agent';

// 1. Implement ContextProvider — you supply the signals
class MyContext implements ContextProvider {
  getContext(): ContextSnapshot {
    return {
      hour: new Date().getHours(),
      dayOfWeek: new Date().getDay(),
      activeWindow: getActiveWindowTitle(),   // Your platform API
      idleSec: getIdleSeconds(),              // Your idle detection
      isFirstSessionToday: checkFirstSession(),
      pendingTaskCount: getTodoCount(),
      sustainedStress: getMoodTrend() === 'stressed',
      recentMoodPositive: getMoodTrend() === 'positive',
    };
  }
}

// 2. Wire suggestions to your UI
const predictor = new Predictor(
  new MyContext(),
  (suggestion) => {
    showNotification(suggestion.message);     // Toast, TTS, sidebar — up to you
    console.log(`[${suggestion.type}] ${suggestion.message}`);
  },
);

// 3. Start polling
predictor.start();
```

---

## What It Predicts

| Type | Trigger | Example |
|------|---------|---------|
| `morning_briefing` | First session, 6–11 AM | *"Morning! You've got 3 things queued up today."* |
| `app_context` | VS Code detected | *"I see you've opened my-project in VS Code. Need any help?"* |
| `task_reminder` | Upcoming task within 1 hour, user idle | *"Heads-up — team standup in about 45 minutes."* |
| `emotional_checkin` | Sustained stress detected | *"Things have been intense lately. How are you actually doing?"* |
| `celebration` | Positive mood shift | *"That felt like a win. Nice."* |
| `reflection` | 2–5 min idle, recurring patterns in memory | *"I was thinking — you tend to have your best focus around 10 AM."* |
| `idle_prompt` | 2–5 min idle, pending tasks | *"You've got 3 things queued up whenever you're ready. No rush."* |

---

## API

### `new Predictor(contextProvider, onSuggestion, dataProviders?, config?)`

| Parameter | Type | Description |
|-----------|------|-------------|
| `contextProvider` | `ContextProvider` | Your implementation — called every poll cycle |
| `onSuggestion` | `SuggestionHandler` | Callback when a suggestion is generated |
| `dataProviders` | `DataProviders` | Optional memory patterns and task feeds |
| `config` | `PredictorConfig` | Timing and threshold overrides |

### `ContextSnapshot`

| Field | Type | Description |
|-------|------|-------------|
| `hour` | `number` | Current hour (0-23) |
| `dayOfWeek` | `number` | Day of week (0=Sunday) |
| `activeWindow` | `string` | Active window/app title |
| `idleSec` | `number` | Seconds since last user interaction |
| `isFirstSessionToday` | `boolean` | First session today? |
| `pendingTaskCount` | `number` | Number of pending tasks |
| `sustainedStress` | `boolean` | Sustained negative mood? |
| `recentMoodPositive` | `boolean` | Recent positive mood shift? |

### `PredictorConfig`

| Option | Default | Description |
|--------|---------|-------------|
| `pollIntervalMs` | `30000` | How often to check context |
| `cooldownMs` | `300000` | Minimum time between suggestions |
| `minConfidence` | `0.5` | Threshold for emitting suggestions |

### `DataProviders`

| Method | Returns | Used for |
|--------|---------|----------|
| `getPatterns()` | `{ observation, occurrences }[]` | Morning briefings, idle reflections |
| `getUpcomingTasks()` | `{ description, triggerTime }[]` | Task reminders |

### Methods

| Method | Description |
|--------|-------------|
| `start()` | Begin the polling loop |
| `stop()` | Stop the polling loop |
| `pollOnce()` | Trigger a single poll cycle (for testing) |
| `resetTodayFlag()` | Reset the "first session today" tracker |

---

## Enriching Suggestions with Memory

The predictor becomes more interesting when you feed it patterns from your agent's memory:

```typescript
const predictor = new Predictor(
  contextProvider,
  onSuggestion,
  {
    getPatterns: () => [
      { observation: 'You tend to have your best focus around 10 AM', occurrences: 5 },
      { observation: 'You usually check GitHub first thing', occurrences: 3 },
    ],
    getUpcomingTasks: () => taskScheduler.getUpcoming(),
  },
);
```

Morning briefings weave in the top pattern. Idle reflections draw from recurring observations. The more context you provide, the more natural the suggestions feel.

---

## Design Philosophy

1. **Inversion of initiative** — The agent acts before being asked. This is the core idea: context tells you what's happening, prediction tells you what to say about it.

2. **Bring your own signals** — The `ContextProvider` interface means you're not locked into any platform. Electron, web, CLI, mobile — implement the 8 fields and you're done.

3. **Confidence gating** — Every suggestion carries a confidence score. Only suggestions above your threshold are emitted. This prevents spam and lets you tune aggressiveness.

4. **Cooldown protection** — Built-in cooldown prevents the agent from being chatty. Default is 5 minutes between suggestions.

5. **Silent failure** — The predictor never crashes your app. All errors are caught silently — prediction is a nice-to-have, never a must-have.

---

## License

MIT — see [LICENSE](./LICENSE).

Built by [FutureSpeak.AI](https://futurespeak.ai) as part of [Agent Friday](https://github.com/FutureSpeakAI/Agent-Friday), the world's most trustworthy AI assistant.
