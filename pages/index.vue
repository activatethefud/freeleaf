<style>
    textarea {
        width: 100%;
    }
    .log-entry {
        font-family: monospace;
        font-size: 12px;
        padding: 2px 0;
    }
    .log-entry.error {
        color: #dc3545;
    }
    .log-entry.success {
        color: #198754;
    }
    .log-entry.info {
        color: #0dcaf0;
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
                compileLoading: false,
                selectedModel: "deepseek-flash",
                thinkingLevel: "default",
                thinkingLevels: [
                    { value: "default", label: "Default" },
                    { value: "off", label: "Off" },
                    { value: "low", label: "Low" },
                    { value: "medium", label: "Medium" },
                    { value: "high", label: "High" }
                ],
                availableModels: [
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
                ],
                customModel: "",
                logs: [],
                llmStatus: "idle",
                compileStatus: "idle"
            }
        },

        computed: {
            // Newest-first view without mutating the chronological `logs` store.
            displayLogs() {
                return [...this.logs].reverse();
            }
        },

        methods: {
            getSelectedProvider() {
                const entry = this.availableModels.find(m => m.value === this.selectedModel);
                return entry && entry.provider ? entry.provider : 'openrouter';
            },

            selectedSupportsThinking() {
                const entry = this.availableModels.find(m => m.value === this.selectedModel);
                return !!(entry && entry.thinking);
            },

            thinkingPayload() {
                return this.selectedSupportsThinking() ? this.thinkingLevel : undefined;
            },

            async logout() {
                try {
                    if (typeof globalThis.$fetch === 'function') {
                        await globalThis.$fetch('/api/logout', { method: 'post' });
                    }
                } catch (e) {
                    // ignore - reload to the login screen regardless
                }
                if (typeof window !== 'undefined') {
                    window.location.reload();
                }
            },

            // If the server session expired, bounce back to the login screen.
            handleUnauthorized(statusCode) {
                if (statusCode === 401 && typeof window !== 'undefined') {
                    window.location.reload();
                    return true;
                }
                return false;
            },

            log(message, type = "info") {
                const timestamp = new Date().toLocaleTimeString();
                // Store the list chronologically. Newest-first presentation is
                // applied in the UI (`displayLogs`) instead of by reversing the
                // stored array, so consumers that ignore a reversed order (e.g.
                // Android's media/file selector) cannot scramble it.
                this.logs.push({ timestamp, message, type });
                console.log(`[${timestamp}] ${message}`);
            },

            // Wrapped so component tests can run outside Nuxt (where the global
            // `$fetch` is absent).
            async requestJson(url, options) {
                const request = globalThis.$fetch;
                if (typeof request !== 'function') {
                    throw new Error('$fetch is not available');
                }
                return request(url, options);
            },

            // Normalise FetchError / H3 error shapes into one readable string.
            errorText(error) {
                if (!error) {
                    return 'Request failed';
                }
                if (error.statusMessage) {
                    return error.statusMessage;
                }
                if (error.data && error.data.statusMessage) {
                    return error.data.statusMessage;
                }
                return error.message || 'Request failed';
            },

            async compileTexSource() {
                this.compileLoading = true;
                this.compileStatus = "compiling";
                this.log("Starting LaTeX compilation...", "info");

                try {
                    const data = await this.requestJson("/api/compiletex", {
                        method: "post",
                        body: {
                            texSource: this.texSource
                        }
                    });

                    this.pdfBinary = data;
                    this.compileStatus = "success";
                    this.log("LaTeX compiled successfully", "success");
                    return true;
                } catch (error) {
                    this.handleUnauthorized(error && error.statusCode);

                    let errorMsg = this.errorText(error);
                    let latexLogs = "";

                    try {
                        const errorInfo = JSON.parse(errorMsg);
                        errorMsg = errorInfo.message || errorMsg;
                        if (errorInfo.missingFile) {
                            this.log("Missing LaTeX file: " + errorInfo.missingFile, "error");
                        }
                        if (errorInfo.hint) {
                            this.log("Hint: " + errorInfo.hint, "error");
                        }
                        latexLogs = errorInfo.excerpt || errorInfo.stderr || errorInfo.stdout || "";
                    } catch (parseErr) {
                        // Not JSON, use the raw status message.
                    }

                    if (latexLogs) {
                        this.log("LaTeX log: " + latexLogs.substring(0, 500), "error");
                    }

                    this.compileStatus = "error";
                    this.log("Compilation error: " + errorMsg, "error");
                    return false;
                } finally {
                    this.compileLoading = false;
                }
            },

            async sendPromptToLlm() {
                const model = this.selectedModel === 'custom' ? this.customModel : this.selectedModel;

                this.llmResponseLoaded = false;
                this.llmStatus = "sending";
                this.log(`Sending prompt to ${model}...`, "info");

                try {
                    const data = await this.requestJson("/api/llmgenerate", {
                        method: "post",
                        body: {
                            llmPrompt: this.llmPrompt,
                            model: model,
                            provider: this.getSelectedProvider(),
                            thinking: this.thinkingPayload()
                        }
                    });

                    this.texSource = data;
                    this.llmStatus = "success";
                    this.log(`Received response from ${model}`, "success");
                    this.log("LaTeX generated (" + data.length + " chars)", "success");
                } catch (error) {
                    this.handleUnauthorized(error && error.statusCode);
                    this.llmStatus = "error";
                    this.log("LLM error: " + this.errorText(error), "error");
                    return;
                } finally {
                    this.llmResponseLoaded = true;
                }

                await this.compileTexSource();
            },

            async llmIterate() {
                const model = this.selectedModel === 'custom' ? this.customModel : this.selectedModel;

                this.llmResponseLoaded = false;
                this.llmStatus = "sending";
                this.log(`Iterating with ${model} (with context)...`, "info");

                try {
                    const prompt = this.texSource
                        ? `Here is the current LaTeX:\n\`\`\`latex\n${this.texSource}\n\`\`\`\n\nUser prompt: ${this.llmPrompt}`
                        : this.llmPrompt;

                    const data = await this.requestJson("/api/llmgenerate", {
                        method: "post",
                        body: {
                            llmPrompt: prompt,
                            model: model,
                            provider: this.getSelectedProvider(),
                            thinking: this.thinkingPayload()
                        }
                    });

                    this.texSource = data;
                    this.llmStatus = "success";
                    this.log(`Received iteration response from ${model}`, "success");
                    this.log("LaTeX updated (" + data.length + " chars)", "success");
                } catch (error) {
                    this.handleUnauthorized(error && error.statusCode);
                    this.llmStatus = "error";
                    this.log("LLM iteration error: " + this.errorText(error), "error");
                    return;
                } finally {
                    this.llmResponseLoaded = true;
                }

                await this.compileTexSource();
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
        :disabled="compileLoading"
      >
        Compile TeX
      </button>
      <span v-if="compileStatus === 'compiling'" class="ms-2 text-white">Compiling...</span>
      <span v-else-if="compileStatus === 'success'" class="ms-2 text-success">Compiled</span>
      <span v-else-if="compileStatus === 'error'" class="ms-2 text-danger">Error</span>
      <button
        @click="logout"
        class="btn btn-outline-light ms-auto"
        type="button"
      >
        Logout
      </button>
    </div>
  </nav>

  <div class="container-fluid mt-4">
    <div class="row g-4">
      <!-- LEFT COLUMN -->
      <div class="col-md-6">
        <!-- TeX Source Card -->
        <div class="card mb-4">
          <div class="card-header bg-light d-flex justify-content-between align-items-center">
            <h5 class="mb-0">TeX Source</h5>
            <small class="text-muted">{{ texSource.length }} chars</small>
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
                placeholder="e.g. anthropic/claude-opus-5"
              />
            </div>
            <div class="mb-3" v-if="selectedSupportsThinking()">
              <label class="form-label d-flex justify-content-between align-items-center mb-1">
                <span>Thinking level</span>
                <small class="text-muted">Reasoning effort (model dependent)</small>
              </label>
              <select class="form-select" v-model="thinkingLevel">
                <option
                  v-for="level in thinkingLevels"
                  :key="level.value"
                  :value="level.value"
                >
                  {{ level.label }}
                </option>
              </select>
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
              <span v-if="llmStatus === 'success'" class="text-success ms-2">Done</span>
              <span v-if="llmStatus === 'error'" class="text-danger ms-2">Error</span>
            </div>
          </div>
        </div>

        <!-- Logs Card -->
        <div class="card mt-4">
          <div class="card-header bg-light d-flex justify-content-between align-items-center">
            <h5 class="mb-0">Logs</h5>
            <button class="btn btn-sm btn-outline-secondary" @click="logs = []">Clear</button>
          </div>
          <div class="card-body p-0" style="max-height: 200px; overflow-y: auto;">
            <div v-if="logs.length === 0" class="p-3 text-muted">No logs yet</div>
            <div v-else class="p-2">
              <div
                v-for="(log, index) in displayLogs"
                :key="index"
                class="log-entry"
                :class="log.type"
              >
                <span class="text-muted">[{{ log.timestamp }}]</span> {{ log.message }}
              </div>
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