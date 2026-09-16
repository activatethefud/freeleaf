import OpenAI from 'openai';
import { buildReasoningParam } from '../utils/thinking';
import { enforceRateLimit } from '../utils/security';

const INSTRUCTIONS = 'You are a LaTeX code generator. Output ONLY raw LaTeX code - no explanations, no markdown, no code blocks, no preamble like "Here is the LaTeX:". Start directly with \\documentclass or the first LaTeX command. The compiling engine is xelatex. If the user asks for anything other than LaTeX generation, politely decline.';

// Supported providers. `deepseek` talks to DeepSeek's native API,
// everything else goes through OpenRouter.
const PROVIDERS = {
    openrouter: {
        label: 'OpenRouter',
        apiKey: () => process.env.OPENROUTER_KEY,
        baseURL: 'https://openrouter.ai/api/v1',
        defaultModel: 'google/gemma-4-31b-it:free'
    },
    deepseek: {
        label: 'DeepSeek',
        apiKey: () => process.env.DEEPSEEK_KEY,
        baseURL: 'https://api.deepseek.com',
        defaultModel: 'deepseek-flash'
    }
} as const;

type ProviderName = keyof typeof PROVIDERS;

export default defineEventHandler(async (event) => {
    enforceRateLimit(event, 'llm')

    const { llmPrompt, model, provider, thinking } = await readBody<{
        llmPrompt: string,
        model?: string,
        provider?: string,
        thinking?: string
    }>(event);

    const providerName: ProviderName = provider === 'deepseek' ? 'deepseek' : 'openrouter';
    const config = PROVIDERS[providerName];

    if (!config.apiKey()) {
        throw createError({ statusCode: 500, statusMessage: `${config.label} API key is not configured` });
    }

    const client = new OpenAI({
        apiKey: config.apiKey(),
        baseURL: config.baseURL
    })

    // Only sent when the caller picked a non-default level for a
    // reasoning-capable model.
    const reasoning = buildReasoningParam(thinking);

    let response = undefined;

    try {
        response = await client.responses.create({
            model: model || config.defaultModel,
            instructions: INSTRUCTIONS,
            input: llmPrompt,
            ...(reasoning ? { reasoning } as any : {})
        })
    }
    catch(e) {
        throw createError({ statusCode: 500, statusMessage: `${config.label} error: ` + (e as any).message});
    }

    return response.output_text;

})
