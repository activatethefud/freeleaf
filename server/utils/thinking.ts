/**
 * Thinking / reasoning-effort levels.
 *
 * Maps the UI's friendly level onto the provider-agnostic `reasoning.effort`
 * parameter understood by both OpenRouter and DeepSeek's Responses API.
 * Kept dependency-free so it can be unit-tested directly.
 */

export type ThinkingLevel = 'default' | 'off' | 'minimal' | 'low' | 'medium' | 'high';

/** Levels offered in the UI, in display order. */
export const THINKING_LEVELS: ReadonlyArray<{ value: ThinkingLevel; label: string }> = [
    { value: 'default', label: 'Default' },
    { value: 'off', label: 'Off' },
    { value: 'low', label: 'Low' },
    { value: 'medium', label: 'Medium' },
    { value: 'high', label: 'High' }
];

const EFFORT_BY_LEVEL: Partial<Record<ThinkingLevel, string>> = {
    off: 'none',
    minimal: 'minimal',
    low: 'low',
    medium: 'medium',
    high: 'high'
};

export interface ReasoningParam {
    effort: string;
}

/**
 * Build the `reasoning` argument for a request. Returns `undefined` for the
 * provider default (i.e. don't send the parameter at all) and for unknown
 * levels, so callers can safely omit it.
 */
export function buildReasoningParam(level?: string | null): ReasoningParam | undefined {
    if (!level || level === 'default') {
        return undefined;
    }
    const effort = EFFORT_BY_LEVEL[level as ThinkingLevel];
    return effort ? { effort } : undefined;
}
