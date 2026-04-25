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
                llmResponseLoaded: true,
                selectedModel: "google/gemma-3-27b-it",
                availableModels: [
                    { value: "google/gemma-3-27b-it", label: "Gemma 3 27B (free)" },
                    { value: "deepseek/deepseek-r1", label: "DeepSeek R1 (free)" },
                    { value: "qwen/qwen-3-32b", label: "Qwen 3 32B (free)" },
                    { value: "anthropic/claude-3.5-sonnet", label: "Claude 3.5 Sonnet" },
                    { value: "openai/gpt-4o", label: "GPT-4o" },
                    { value: "openai/gpt-4o-mini", label: "GPT-4o Mini" },
                    { value: "meta-llama/llama-3.1-405b-instruct", label: "Llama 3.1 405B" },
                    { value: "mistralai/mistral-large", label: "Mistral Large" },
                    { value: "custom", label: "Custom model..." }
                ],
                customModel: ""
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

                const model = this.selectedModel === 'custom' ? this.customModel : this.selectedModel;

                const { data } = await useFetch("/api/llmgenerate", {
                    method: "post",
                    body: {
                        llmPrompt: this.llmPrompt,
                        model: model
                    }
                })

                this.texSource = data.value;
                this.llmResponseLoaded = true;
            },

            async llmIterate() {
                this.llmResponseLoaded = false;

                const model = this.selectedModel === 'custom' ? this.customModel : this.selectedModel;

                const prompt = this.texSource
                    ? `Here is the current LaTeX:\n\`\`\`latex\n${this.texSource}\n\`\`\`\n\nUser prompt: ${this.llmPrompt}`
                    : this.llmPrompt;

                const { data } = await useFetch("/api/llmgenerate", {
                    method: "post",
                    body: {
                        llmPrompt: prompt,
                        model: model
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
            <div class="mb-3">
              <label class="form-label">Model</label>
              <select class="form-select" v-model="selectedModel">
                <option
                  v-for="model in availableModels"
                  :key="model.value"
                  :value="model.value"
                >
                  {{ model.label }}
                </option>
              </select>
              <input
                v-if="selectedModel === 'custom'"
                type="text"
                class="form-control mt-2"
                v-model="customModel"
                placeholder="e.g. anthropic/claude-3-opus"
              />
            </div>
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
              <button
                @click="llmIterate"
                class="btn btn-outline-primary me-3"
                type="button"
                :disabled="!texSource"
                title="Iterate on current LaTeX"
              >
                LLM Iterate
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