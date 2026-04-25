<script>
    import CryptoJSW from '@originjs/crypto-js-wasm';

    export default {
        name: "BasicAuth",
        data() {
            return {
                loggedIn: false,
                formUsername: "",
                formPassword: "",
                wasmLoaded: false,
                wasmLoading: true
            }
        },

        async mounted() {
            await CryptoJSW.SHA256.loadWasm();
            this.wasmLoaded = true;
            this.wasmLoading = false;
        },

        methods: {
            async login() {
                if (!this.wasmLoaded) {
                    return;
                }

                const { data } = await useFetch("/api/auth", {
                    method: "post",
                    body: {
                        username: this.formUsername,
                        password: CryptoJSW.SHA256(this.formPassword).toString()
                    }
                })

                this.loggedIn = data.value;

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

                        <input type="submit" hidden/>
                        <a
                            @click="login"
                            class="btn btn-primary btn-md mt-3"
                            role="button"
                        >
                            Login
                        </a>

                    </form>
                </div>
            </div>
        </div>
    </div>
</template>