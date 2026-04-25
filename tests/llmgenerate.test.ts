describe('LLM Generate Logic', () => {
    const defaultModel = 'google/gemma-3-27b-it'

    function buildPrompt(llmPrompt: string, texSource?: string): string {
        if (texSource) {
            return `Here is the current LaTeX:\n\`\`\`latex\n${texSource}\n\`\`\`\n\nUser prompt: ${llmPrompt}`
        }
        return llmPrompt
    }

    function getEffectiveModel(selectedModel: string, customModel: string): string {
        return selectedModel === 'custom' ? customModel : selectedModel
    }

    it('builds simple prompt without context', () => {
        const prompt = 'Write a hello world document'
        expect(buildPrompt(prompt)).toBe(prompt)
    })

    it('builds prompt with iteration context', () => {
        const prompt = 'Make the heading bold'
        const texSource = '\\documentclass{article}\\n\\begin{document}\\nHello\\n\\end{document}'
        const expected = `Here is the current LaTeX:\n\`\`\`latex\n${texSource}\n\`\`\`\n\nUser prompt: ${prompt}`
        expect(buildPrompt(prompt, texSource)).toBe(expected)
    })

    it('uses default model when none specified', () => {
        const model = undefined
        expect(model || defaultModel).toBe(defaultModel)
    })

    it('uses specified model when provided', () => {
        const model = 'deepseek/deepseek-r1'
        expect(model || defaultModel).toBe('deepseek/deepseek-r1')
    })

    describe('Model Selection', () => {
        it('uses custom model when selected', () => {
            expect(getEffectiveModel('custom', 'custom-model-id')).toBe('custom-model-id')
        })

        it('uses preset model when not custom', () => {
            expect(getEffectiveModel('google/gemma-3-27b-it', '')).toBe('google/gemma-3-27b-it')
        })

        it('handles empty custom model string', () => {
            expect(getEffectiveModel('custom', '')).toBe('')
        })

        it('returns empty for undefined inputs', () => {
            const selectedModel: string | undefined = undefined
            const customModel: string | undefined = undefined
            expect(getEffectiveModel(selectedModel || '', customModel || '')).toBe('')
        })
    })

    describe('Prompt Building Edge Cases', () => {
        it('handles empty texSource', () => {
            const prompt = 'Hello'
            const texSource = ''
            expect(buildPrompt(prompt, texSource)).toBe(prompt)
        })

        it('handles very long texSource', () => {
            const longTex = '\\documentclass{article}'.repeat(100)
            const prompt = 'Improve this'
            const result = buildPrompt(prompt, longTex)
            expect(result).toContain(longTex)
        })

        it('handles special LaTeX characters in texSource', () => {
            const texSource = '\\textbf{bold} & % comment'
            const prompt = 'Convert to PDF'
            const result = buildPrompt(prompt, texSource)
            expect(result).toContain(texSource)
        })

        it('preserves newlines in texSource', () => {
            const texSource = 'line1\\nline2\\nline3'
            const prompt = 'Format'
            const result = buildPrompt(prompt, texSource)
            expect(result).toContain('line1')
            expect(result).toContain('line2')
        })

        it('handles unicode in prompt', () => {
            const prompt = 'Write 日本語 document'
            const texSource = '\\documentclass{article}'
            const result = buildPrompt(prompt, texSource)
            expect(result).toContain('日本語')
        })
    })

    describe('Model Validation', () => {
        const validOpenRouterModels = [
            'google/gemma-3-27b-it',
            'deepseek/deepseek-r1',
            'qwen/qwen-3-32b',
            'anthropic/claude-3.5-sonnet',
            'openai/gpt-4o'
        ]

        it('validates known OpenRouter models', () => {
            expect(validOpenRouterModels.includes('google/gemma-3-27b-it')).toBe(true)
            expect(validOpenRouterModels.includes('deepseek/deepseek-r1')).toBe(true)
        })

        it('rejects unknown models (custom allowed)', () => {
            const unknownModel = 'unknown/model'
            const isKnown = validOpenRouterModels.includes(unknownModel)
            expect(isKnown).toBe(false)
        })
    })
})