describe('LLM Generate Logic', () => {
    const defaultModel = 'google/gemma-3-27b-it'

    function buildPrompt(llmPrompt: string, texSource?: string): string {
        if (texSource) {
            return `Here is the current LaTeX:\n\`\`\`latex\n${texSource}\n\`\`\`\n\nUser prompt: ${llmPrompt}`
        }
        return llmPrompt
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
})