<style>
    textarea {
        width: 100%;
    }
</style>

<script>
    export default {
        data() {
            return {
                welcome: "Hello world",
                texSource: "",
                llmOutput: "",
                pdfBinary: ""
            }
        },

        methods: {
            async compileTexSource() {
                const { data } = await useFetch("/api/compiletex",{
                    method: "post",
                    body: {
                        texSource: this.texSource
                    }
                });
                this.pdfBinary = data.value;
            },

            sendPromptToLLM() {

            },
            
            async greet() {
                const { data }= await useFetch("/api/greet")
                console.log(data.value);
            }

        }
    }
</script>

<template>
    <div>
        <p>LLM Input</p>
        <textarea rows=5></textarea>
        
    </div>
    <button @click="greet">LLM Generate</button>
    <button @click="compileTexSource">Compile Tex</button>
    <div>
        <p>Tex Source</p>
        <textarea rows=30 v-model="texSource"></textarea>
    </div>

    <div>
        <iframe :src="'data:application/pdf;base64,' + pdfBinary"></iframe>
    </div>
</template>