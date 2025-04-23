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
                pdfBinary: "",
                llmPrompt: "",
                llmResponseLoaded: true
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

            async sendPromptToLlm() {
                this.llmResponseLoaded = false;

                const { data } = await useFetch("/api/llmgenerate", {
                    method: "post",
                    body: {
                       llmPrompt: this.llmPrompt
                    }
                })

                this.texSource = data.value;
                this.llmResponseLoaded = true;
            },
            
        }
    }
</script>

<template>
    <nav class="navbar navbar-expand-sm navbar-light bg-primary sticky-top">
        <div class="container-fluid">
            <a @click="compileTexSource" class="btn btn-secondary btn-md " role="button">Compile Tex</a>
            
        </div>
    </nav>
    <div class="container-fluid">
        <div class="row">
            <div class="col-6">

                
                <div>
                    <p>Tex Source</p>
                    <MonacoEditor v-model="texSource" lang="latex" :style="{ height: '500px'}"/>
                </div>

                <div class="mb-3">
                    <p>LLM Input</p>
                    <textarea class="form-control mb-3" rows=5 v-model="llmPrompt"></textarea>
                    <div class="row align-items-center">
                        <a @click="sendPromptToLlm" class="btn btn-primary btn-md mx-1 col-3" role="button">LLM Generate</a>
                        <div v-if="!llmResponseLoaded" class="spinner-border" role="status"></div>
                    </div>

                </div>
                
            </div>

            <div class="col-6">
                    <iframe class="w-100 h-100" :src="'data:application/pdf;base64,' + pdfBinary"></iframe>
            </div>
        </div>
    </div>
</template>