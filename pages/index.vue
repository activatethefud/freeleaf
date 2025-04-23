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

        mounted() {
            // Load Bootstrap CSS only when this component mounts
            const link = document.createElement('link')
            link.href = 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css'
            link.rel = 'stylesheet'
            document.head.appendChild(link)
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
    <nav class="navbar navbar-expand-sm navbar-light bg-primary">
        <div class="container-fluid">
            <a @click="compileTexSource" class="btn btn-secondary btn-md " role="button">Compile Tex</a>
        </div>
    </nav>
    <div class="container-fluid">
        <div class="row">
            <div class="col-6">

                
                <div>
                    <p>Tex Source</p>
                    <textarea class="form-control" rows=30 v-model="texSource"></textarea>
                </div>

                <div class="mb-3">
                    <p>LLM Input</p>
                    <textarea class="form-control" rows=5></textarea>        
                    <a @click="greet" class="btn btn-primary btn-md mx-1" href="#" role="button">LLM Generate</a>
                </div>
                
            </div>

            <div class="col-6">
                    <iframe class="w-100 h-100" :src="'data:application/pdf;base64,' + pdfBinary"></iframe>
            </div>
        </div>
    </div>
</template>