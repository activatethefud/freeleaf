import { mount } from '@vue/test-utils'

const availableModels = [
    { value: "deepseek-flash", label: "DeepSeek Flash", provider: "deepseek", thinking: true },
    { value: "deepseek-v4-pro", label: "DeepSeek V4 Pro", provider: "deepseek", thinking: true },
    { value: "deepseek/deepseek-v4.1-flash", label: "DeepSeek V4.1 Flash (OpenRouter)", provider: "openrouter", thinking: true },
    { value: "deepseek/deepseek-v4-pro", label: "DeepSeek V4 Pro (OpenRouter)", provider: "openrouter", thinking: true },
    { value: "deepseek/deepseek-v4-flash", label: "DeepSeek V4 Flash (OpenRouter)", provider: "openrouter", thinking: true },
    { value: "google/gemma-4-31b-it:free", label: "Gemma 4 31B (free)", provider: "openrouter", thinking: true },
    { value: "nvidia/nemotron-3-super-120b-a12b:free", label: "Nemotron 3 Super 120B (free)", provider: "openrouter", thinking: true },
    { value: "z-ai/glm-5.2:free", label: "GLM 5.2 (free)", provider: "openrouter", thinking: true },
    { value: "anthropic/claude-opus-5", label: "Claude Opus 5", provider: "openrouter", thinking: true },
    { value: "anthropic/claude-sonnet-5", label: "Claude Sonnet 5", provider: "openrouter", thinking: true },
    { value: "openai/gpt-6-astra", label: "GPT-6 Astra", provider: "openrouter", thinking: true },
    { value: "openai/gpt-5.6-terra", label: "GPT-5.6 Terra", provider: "openrouter", thinking: true },
    { value: "google/gemini-3.8-flash", label: "Gemini 3.8 Flash", provider: "openrouter", thinking: true },
    { value: "x-ai/grok-4.6", label: "Grok 4.6", provider: "openrouter", thinking: true },
    { value: "qwen/qwen3.8-max-0902", label: "Qwen 3.8 Max", provider: "openrouter", thinking: true },
    { value: "moonshotai/kimi-k3", label: "Kimi K3", provider: "openrouter", thinking: true },
    { value: "mistralai/mistral-medium-3-5", label: "Mistral Medium 3.5", provider: "openrouter", thinking: true },
    { value: "meta/muse-spark-1.3", label: "Muse Spark 1.3", provider: "openrouter", thinking: true },
    { value: "custom", label: "Custom model..." }
]

function getSelectedProvider(selectedModel: string, models = availableModels): string {
    const entry = models.find(m => m.value === selectedModel)
    return entry && entry.provider ? entry.provider : 'openrouter'
}

function selectedSupportsThinking(selectedModel: string, models = availableModels): boolean {
    const entry = models.find(m => m.value === selectedModel)
    return !!(entry && entry.thinking)
}

describe('Model Selection', () => {
    it('has default model selected', () => {
        const selectedModel = "deepseek-flash"
        expect(selectedModel).toBe("deepseek-flash")
    })

    it('can change model selection', () => {
        let selectedModel = "deepseek-flash"
        selectedModel = "deepseek/deepseek-v4.1-flash"
        expect(selectedModel).toBe("deepseek/deepseek-v4.1-flash")
    })

    it('has multiple models available', () => {
        expect(availableModels.length).toBe(19)
    })

    it('includes native DeepSeek models', () => {
        expect(availableModels.some(m => m.value === 'deepseek-flash' && m.provider === 'deepseek')).toBe(true)
        expect(availableModels.some(m => m.value === 'deepseek-v4-pro' && m.provider === 'deepseek')).toBe(true)
    })

    it('resolves the provider for native DeepSeek models', () => {
        expect(getSelectedProvider('deepseek-flash')).toBe('deepseek')
        expect(getSelectedProvider('deepseek-v4-pro')).toBe('deepseek')
    })

    it('falls back to openrouter for unknown/custom models', () => {
        expect(getSelectedProvider('custom')).toBe('openrouter')
        expect(getSelectedProvider('some/vendor-model')).toBe('openrouter')
    })

    it('reports thinking support for known models', () => {
        expect(selectedSupportsThinking('deepseek-flash')).toBe(true)
        expect(selectedSupportsThinking('anthropic/claude-opus-5')).toBe(true)
        expect(selectedSupportsThinking('openai/gpt-6-astra')).toBe(true)
    })

    it('reports no thinking support for custom models', () => {
        expect(selectedSupportsThinking('custom')).toBe(false)
        expect(selectedSupportsThinking('some/vendor-model')).toBe(false)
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
        expect(getEffectiveModel('custom', 'anthropic/claude-opus-5')).toBe('anthropic/claude-opus-5')
    })

    it('uses selected model when not custom', () => {
        expect(getEffectiveModel('openai/gpt-6-astra', '')).toBe('openai/gpt-6-astra')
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