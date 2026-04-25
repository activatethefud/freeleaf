import { createError } from 'h3'

interface User {
    username: string
    password: string
}

function parseUsersFromEnv(): User[] {
    const users: User[] = []
    const usersEnv = process.env.USERS

    if (!usersEnv) {
        return []
    }

    const userLines = usersEnv.split(',')
    for (const line of userLines) {
        const [username, password] = line.split(':')
        if (username && password) {
            users.push({ username: username.trim(), password: password.trim() })
        }
    }

    return users
}

const users = parseUsersFromEnv()

export default defineEventHandler(async (event) => {
    const { username, password } = await readBody<{ username: string, password: string }>(event);

    if (!username || !password) {
        throw createError({ statusCode: 400, statusMessage: "Missing username or password" });
    }

    if (users.length === 0) {
        throw createError({ statusCode: 500, statusMessage: "No users configured" });
    }

    for (const user of users) {
        if (user.username === username && user.password === password) {
            return true;
        }
    }

    return false;

})