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
            instructions: 'You are a bot that only generates latex code output. \
                           Do not output any surrounding markdown. \
                           Make sure to output correct latex code.\
                           The compiling engine is xelatex.',
            input: llmPrompt
        })
    }
    catch(e) {
        throw createError({ statusCode: 500, statusMessage: "OpenRouter error: " + (e as any).message});
    }

    return response.output_text;

})