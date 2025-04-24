
const users = [
    {
        username: "nikola",
        password: "REMOVED_SECRET_HASH"
    }
]

export default defineEventHandler(async (event) => {
    const { username, password } = await readBody<{ username: string, password: string}>(event);

    if(!username || !password) {
        throw createError({ statusCode: 500, statusMessage: "Body missing username or password field"});
    }

    for(let user of users) {
        if(user.username == username && user.password == password) {
            return true;
        }
    }

    return false;

})

