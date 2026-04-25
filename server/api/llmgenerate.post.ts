import OpenAI from 'openai';

export default defineEventHandler(async (event) => {
    const { llmPrompt, model } = await readBody<{ llmPrompt: string, model?: string }>(event);

    const client = new OpenAI({
        apiKey: process.env.OPENROUTER_KEY,
        baseURL: 'https://openrouter.ai/api/v1'
    })

    let response = undefined;

    try {
        response = await client.responses.create({
            model: model || 'google/gemma-3-27b-it',
            instructions: 'You are a LaTeX code generator. Output ONLY raw LaTeX code - no explanations, no markdown, no code blocks, no preamble like "Here is the LaTeX:". Start directly with \\documentclass or the first LaTeX command. The compiling engine is xelatex. If the user asks for anything other than LaTeX generation, politely decline.',
            input: llmPrompt
        })
    }
    catch(e) {
        throw createError({ statusCode: 500, statusMessage: "OpenRouter error: " + (e as any).message});
    }

    return response.output_text;

})