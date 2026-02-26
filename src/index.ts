/**
 * predictive-agent — Proactive suggestion engine for AI agents.
 *
 * Polls context signals (time, activity, idle, mood, tasks) and generates
 * natural-language suggestions at the right moment.
 *
 * @module predictive-agent
 * @see https://github.com/FutureSpeakAI/predictive-agent
 */

export { Predictor } from './predictor';

export type {
  PredictionSuggestion,
  ContextSnapshot,
  ContextProvider,
  SuggestionHandler,
  DataProviders,
  PredictorConfig,
} from './predictor';
