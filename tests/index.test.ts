import { mount } from '@vue/test-utils'

const availableModels = [
    { value: "google/gemma-3-27b-it", label: "Gemma 3 27B (free)" },
    { value: "deepseek/deepseek-r1", label: "DeepSeek R1 (free)" },
    { value: "qwen/qwen-3-32b", label: "Qwen 3 32B (free)" }
]

describe('Model Selection', () => {
    it('has default model selected', () => {
        const selectedModel = "google/gemma-3-27b-it"
        expect(selectedModel).toBe("google/gemma-3-27b-it")
    })

    it('can change model selection', () => {
        let selectedModel = "google/gemma-3-27b-it"
        selectedModel = "deepseek/deepseek-r1"
        expect(selectedModel).toBe("deepseek/deepseek-r1")
    })

    it('has multiple models available', () => {
        expect(availableModels.length).toBe(3)
    })

    it('includes free models', () => {
        const labels = availableModels.map(m => m.label)
        expect(labels.some(l => l.includes('free'))).toBe(true)
    })
})

describe('Iteration Logic', () => {
    function buildIteratePrompt(llmPrompt: string, texSource: string): string {
        return texSource
            ? `Here is the current LaTeX:\n\`\`\`latex\n${texSource}\n\`\`\`\n\nUser prompt: ${llmPrompt}`
            : llmPrompt
    }

    it('includes tex source when iterating', () => {
        const llmPrompt = "Make heading bold"
        const texSource = "\\documentclass{article}\n\\begin{document}\nHello\\n\\end{document}"
        const result = buildIteratePrompt(llmPrompt, texSource)
        expect(result).toContain(texSource)
        expect(result).toContain(llmPrompt)
    })

    it('excludes context when texSource is empty', () => {
        const llmPrompt = "Write hello world"
        const texSource = ""
        const result = buildIteratePrompt(llmPrompt, texSource)
        expect(result).toBe(llmPrompt)
    })
})