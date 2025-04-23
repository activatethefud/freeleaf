<script>
    export default {
        name: "BasicAuth",
        data() {
            return {
                loggedIn: false,
                formUsername: "",
                formPassword: "",
                users: [
                    {
                        username: "nikola",
                        password: "djinabakic"
                    }
                ]
            }
        },

        methods: {
            login() {
                for(let user of this.users) {
                    if(user.username == this.formUsername && user.password == this.formPassword) {
                        this.loggedIn = true;
                        return;
                    }
                }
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
                <form @submit.prevent="login">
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