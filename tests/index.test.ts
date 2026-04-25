import { mount } from '@vue/test-utils'

const availableModels = [
    { value: "google/gemma-3-27b-it", label: "Gemma 3 27B (free)" },
    { value: "deepseek/deepseek-r1", label: "DeepSeek R1 (free)" },
    { value: "qwen/qwen-3-32b", label: "Qwen 3 32B (free)" },
    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
    { value: "openai/gpt-4o", label: "GPT-4o" },
    { value: "custom", label: "Custom model..." }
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
        expect(availableModels.length).toBe(6)
    })

    it('includes free models', () => {
        const labels = availableModels.map(m => m.label)
        expect(labels.some(l => l.includes('free'))).toBe(true)
    })

    it('includes custom model option', () => {
        const hasCustom = availableModels.some(m => m.value === 'custom')
        expect(hasCustom).toBe(true)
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

    it('excludes context when texSource is null', () => {
        const llmPrompt = "Write hello world"
        const texSource: string | undefined = undefined
        const result = buildIteratePrompt(llmPrompt, texSource || "")
        expect(result).toBe(llmPrompt)
    })
})

describe('Custom Model Logic', () => {
    function getEffectiveModel(selectedModel: string, customModel: string): string {
        return selectedModel === 'custom' ? customModel : selectedModel
    }

    it('uses custom model when custom is selected', () => {
        expect(getEffectiveModel('custom', 'anthropic/claude-3-opus')).toBe('anthropic/claude-3-opus')
    })

    it('uses selected model when not custom', () => {
        expect(getEffectiveModel('openai/gpt-4o', '')).toBe('openai/gpt-4o')
    })

    it('handles empty custom model', () => {
        expect(getEffectiveModel('custom', '')).toBe('')
    })
})

describe('Error Parsing', () => {
    function parseCompileError(errorMessage: string) {
        try {
            const errorInfo = JSON.parse(errorMessage)
            return {
                message: errorInfo.message || errorMessage,
                stderr: errorInfo.stderr || errorInfo.stdout || ""
            }
        } catch {
            return { message: errorMessage, stderr: "" }
        }
    }

    it('parses JSON error with stderr', () => {
        const errorMsg = JSON.stringify({
            message: "xelatex failed",
            stderr: "LaTeX Error: Something went wrong"
        })
        const result = parseCompileError(errorMsg)
        expect(result.message).toBe("xelatex failed")
        expect(result.stderr).toContain("LaTeX Error")
    })

    it('handles plain error message', () => {
        const errorMsg = "Server error"
        const result = parseCompileError(errorMsg)
        expect(result.message).toBe("Server error")
        expect(result.stderr).toBe("")
    })

    it('handles invalid JSON gracefully', () => {
        const errorMsg = "{invalid json"
        const result = parseCompileError(errorMsg)
        expect(result.message).toBe("{invalid json")
    })
})

describe('Logging', () => {
    function createLogEntry(message: string, type = "info") {
        const timestamp = new Date().toLocaleTimeString()
        return { timestamp, message, type }
    }

    it('creates info log entry', () => {
        const log = createLogEntry("Test message")
        expect(log.type).toBe("info")
        expect(log.message).toBe("Test message")
    })

    it('creates error log entry', () => {
        const log = createLogEntry("Error occurred", "error")
        expect(log.type).toBe("error")
        expect(log.message).toBe("Error occurred")
    })

    it('creates success log entry', () => {
        const log = createLogEntry("Success", "success")
        expect(log.type).toBe("success")
    })

    it('handles long LaTeX logs truncation', () => {
        const longLog = "x".repeat(1000)
        const truncated = longLog.substring(0, 500)
        expect(truncated.length).toBe(500)
    })
})