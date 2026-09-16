import { describe, it, expect } from 'vitest'
import {
    THINKING_LEVELS,
    buildReasoningParam
} from '../server/utils/thinking'

describe('Thinking levels', () => {
    describe('THINKING_LEVELS', () => {
        it('exposes the expected levels in order', () => {
            expect(THINKING_LEVELS.map(l => l.value)).toEqual([
                'default', 'off', 'low', 'medium', 'high'
            ])
        })

        it('has a human-readable label for every level', () => {
            for (const level of THINKING_LEVELS) {
                expect(level.label.length).toBeGreaterThan(0)
            }
        })
    })

    describe('buildReasoningParam', () => {
        it('omits the parameter for the default level', () => {
            expect(buildReasoningParam('default')).toBeUndefined()
        })

        it('omits the parameter when no level is given', () => {
            expect(buildReasoningParam(undefined)).toBeUndefined()
            expect(buildReasoningParam(null)).toBeUndefined()
            expect(buildReasoningParam('')).toBeUndefined()
        })

        it('maps "off" to effort "none"', () => {
            expect(buildReasoningParam('off')).toEqual({ effort: 'none' })
        })

        it('maps low/medium/high through unchanged', () => {
            expect(buildReasoningParam('low')).toEqual({ effort: 'low' })
            expect(buildReasoningParam('medium')).toEqual({ effort: 'medium' })
            expect(buildReasoningParam('high')).toEqual({ effort: 'high' })
        })

        it('supports an explicit minimal level', () => {
            expect(buildReasoningParam('minimal')).toEqual({ effort: 'minimal' })
        })

        it('ignores unknown levels', () => {
            expect(buildReasoningParam('turbo')).toBeUndefined()
            expect(buildReasoningParam('HIGH')).toBeUndefined()
        })
    })
})
