<script>
    import CryptoJSW from '@originjs/crypto-js-wasm';

    export default {
        name: "BasicAuth",
        data() {
            return {
                loggedIn: false,
                sessionChecked: false,
                formUsername: "",
                formPassword: "",
                errorMessage: "",
                submitting: false,
                wasmLoaded: false,
                wasmLoading: true
            }
        },

        async mounted() {
            await CryptoJSW.SHA256.loadWasm();
            this.wasmLoaded = true;
            this.wasmLoading = false;
            await this.checkSession();
        },

        methods: {
            // Wrapped so component tests can run outside Nuxt (where the global
            // `$fetch` is absent).
            async requestJson(url, options) {
                const request = globalThis.$fetch;
                if (typeof request !== 'function') {
                    return null;
                }
                return request(url, options);
            },

            async checkSession() {
                try {
                    const data = await this.requestJson("/api/session");
                    this.loggedIn = !!(data && data.authenticated);
                } catch (error) {
                    this.loggedIn = false;
                } finally {
                    this.sessionChecked = true;
                }
            },

            async login() {
                if (!this.wasmLoaded || this.submitting) {
                    return;
                }

                this.submitting = true;
                this.errorMessage = "";

                try {
                    // Only the SHA-256 digest of the password is sent; the server
                    // applies scrypt before storing/verifying it.
                    const data = await this.requestJson("/api/auth", {
                        method: "post",
                        body: {
                            username: this.formUsername,
                            password: CryptoJSW.SHA256(this.formPassword).toString()
                        }
                    });

                    this.loggedIn = !!(data && data.authenticated);
                    if (!this.loggedIn) {
                        this.errorMessage = "Invalid username or password";
                    }
                    this.formPassword = "";
                } catch (error) {
                    this.errorMessage = (error && (error.statusMessage || (error.data && error.data.statusMessage)))
                        || "Invalid username or password";
                } finally {
                    this.submitting = false;
                }
            }
        }
    }
</script>

<template>
    <slot v-if="loggedIn"></slot>
    <div v-else>
        <div class="d-flex justify-content-center align-items-center vh-100">
            <div v-if="wasmLoading" class="text-center">
                <div class="spinner-border text-primary mb-3" role="status" style="width: 3rem; height: 3rem;">
                    <span class="visually-hidden">Loading...</span>
                </div>
                <p class="text-muted">Initializing...</p>
            </div>
            <div v-else class="container">
                <h3>Please login</h3>
                <div class="card m-3 p-3" style="width:18rem;">
                    <form @submit.prevent="login" method="POST" action="javascript:void(0);">
                        <div class="form-group">
                            <label for="username">Username</label>
                            <input class="form-control" name="username" type="text" v-model="formUsername" required>
                        </div>
                        <div class="form-group">
                            <label for="password">Password</label>
                            <input class="form-control" name="password" type="password" v-model="formPassword" required>

                        </div>

                        <div v-if="errorMessage" class="alert alert-danger py-2 px-3 mt-3 mb-0 small" role="alert">
                            {{ errorMessage }}
                        </div>

                        <input type="submit" hidden/>
                        <a
                            @click="login"
                            class="btn btn-primary btn-md mt-3"
                            role="button"
                            :aria-busy="submitting"
                        >
                            Login
                        </a>

                    </form>
                </div>
            </div>
        </div>
    </div>
</template>
