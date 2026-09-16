describe('LLM Generate Logic', () => {
    const defaultModel = 'google/gemma-4-31b-it:free'

    const PROVIDERS = {
        openrouter: {
            baseURL: 'https://openrouter.ai/api/v1',
            defaultModel: 'google/gemma-4-31b-it:free'
        },
        deepseek: {
            baseURL: 'https://api.deepseek.com',
            defaultModel: 'deepseek-flash'
        }
    } as const

    function resolveProvider(provider?: string) {
        return provider === 'deepseek' ? PROVIDERS.deepseek : PROVIDERS.openrouter
    }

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
        const model = 'deepseek/deepseek-v4.1-flash'
        expect(model || defaultModel).toBe('deepseek/deepseek-v4.1-flash')
    })

    describe('Model Selection', () => {
        it('uses custom model when selected', () => {
            expect(getEffectiveModel('custom', 'custom-model-id')).toBe('custom-model-id')
        })

        it('uses preset model when not custom', () => {
            expect(getEffectiveModel('google/gemma-4-31b-it:free', '')).toBe('google/gemma-4-31b-it:free')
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

    describe('Provider Routing', () => {
        it('routes native DeepSeek models to the DeepSeek API', () => {
            expect(resolveProvider('deepseek').baseURL).toBe('https://api.deepseek.com')
        })

        it('defaults to OpenRouter when provider is missing', () => {
            expect(resolveProvider(undefined).baseURL).toBe('https://openrouter.ai/api/v1')
        })

        it('uses a DeepSeek-native default model', () => {
            expect(resolveProvider('deepseek').defaultModel).toBe('deepseek-flash')
        })

        it('falls back to OpenRouter for unknown providers', () => {
            expect(resolveProvider('something-else').baseURL).toBe('https://openrouter.ai/api/v1')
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
            'google/gemma-4-31b-it:free',
            'deepseek/deepseek-v4.1-flash',
            'deepseek/deepseek-v4-pro',
            'anthropic/claude-opus-5',
            'openai/gpt-6-astra'
        ]

        const validDeepSeekModels = ['deepseek-flash', 'deepseek-v4-pro']

        it('validates known OpenRouter models', () => {
            expect(validOpenRouterModels.includes('google/gemma-4-31b-it:free')).toBe(true)
            expect(validOpenRouterModels.includes('deepseek/deepseek-v4.1-flash')).toBe(true)
        })

        it('validates known native DeepSeek models', () => {
            expect(validDeepSeekModels.includes('deepseek-flash')).toBe(true)
            expect(validDeepSeekModels.includes('deepseek-v4-pro')).toBe(true)
        })

        it('rejects unknown models (custom allowed)', () => {
            const unknownModel = 'unknown/model'
            const isKnown = validOpenRouterModels.includes(unknownModel)
            expect(isKnown).toBe(false)
        })
    })
})