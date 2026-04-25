import { createError } from 'h3'
import { createHash } from 'crypto'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const password = query.password as string

    if (!password) {
        throw createError({
            statusCode: 400,
            statusMessage: "Missing 'password' query parameter"
        })
    }

    const hash = createHash('sha256').update(password).digest('hex')

    return { hash }
})