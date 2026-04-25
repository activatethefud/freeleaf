import { createError } from 'h3'
import { createHash } from 'crypto'

export default defineEventHandler(async (event) => {
    const query = getQuery(event)
    const str = query.string as string

    if (!str) {
        throw createError({
            statusCode: 400,
            statusMessage: "Missing 'string' query parameter"
        })
    }

    const hash = createHash('sha256').update(str).digest('hex')

    return { hash }
})