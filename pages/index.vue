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
      <button
        @click="compileTexSource"
        class="btn btn-secondary"
        type="button"
      >
        Compile TeX
      </button>
    </div>
  </nav>

  <div class="container-fluid mt-4">
    <div class="row g-4">
      <!-- LEFT COLUMN -->
      <div class="col-md-6">
        <!-- TeX Source Card -->
        <div class="card mb-4">
          <div class="card-header bg-light">
            <h5 class="mb-0">TeX Source</h5>
          </div>
          <div class="card-body p-0">
            <!-- keep your in-place style for height -->
            <MonacoEditor
              v-model="texSource"
              lang="latex"
              :style="{ height: '500px' }"
            />
          </div>
        </div>

        <!-- LLM Prompt Card -->
        <div class="card">
          <div class="card-header bg-light">
            <h5 class="mb-0">LLM Input</h5>
          </div>
          <div class="card-body">
            <textarea
              class="form-control mb-3"
              rows="5"
              v-model="llmPrompt"
              placeholder="Type your LLM prompt here..."
            ></textarea>
            <div class="d-flex align-items-center">
              <button
                @click="sendPromptToLlm"
                class="btn btn-primary me-3"
                type="button"
              >
                LLM Generate
              </button>
              <div
                v-if="!llmResponseLoaded"
                class="spinner-border text-primary"
                role="status"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT COLUMN -->
      <div class="col-md-6">
        <!-- Keep full width/height with a responsive ratio wrapper -->
        <div class="ratio ratio-4x3 border rounded h-75">
          <iframe
            class="rounded"
            :src="'data:application/pdf;base64,' + pdfBinary"
            frameborder="0"
          ></iframe>
        </div>
      </div>
    </div>
  </div>
</template>