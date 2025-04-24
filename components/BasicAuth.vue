<script>
    import CryptoJSW from '@originjs/crypto-js-wasm';

    export default {
        name: "BasicAuth",
        data() {
            return {
                loggedIn: false,
                formUsername: "",
                formPassword: "",
            }
        },

        methods: {
            async login() {
                await CryptoJSW.SHA256.loadWasm();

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
        <div class="container">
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
                    <a @click="login" class="btn btn-primary btn-md mt-3" role="button">Login</a>

                </form>
            </div>
        </div>
    </div>
</template>