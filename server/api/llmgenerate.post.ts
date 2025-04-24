import OpenAI from 'openai';

export default defineEventHandler(async (event) => {
    const { llmPrompt } = await readBody(event);


    const client = new OpenAI({
        apiKey: process.env.OPENAI_KEY
    })

    let response = undefined;

    try {
        response = await client.responses.create({
            model: process.env.OPENAI_GPT_MODEL as string,
            instructions: 'You are a bot that only generates latex code output. \
                           Do not output any surrounding markdown. \
                           Make sure to output correct latex code.\
                           The compiling engine is xelatex.',
            input: llmPrompt
        })
    }
    catch(e) {
        throw createError({ statusCode: 500, statusMessage: "OpenAI error: " + (e as any).message});
    }
    
    return response.output_text;

})