import { getUserStore, getUsersDbPath, sha256Hex } from '../utils/users'

/**
 * Seed a user on startup from SEED_USER / SEED_PASSWORD (plaintext, kept out of
 * source). The password is SHA-256'd to match what the browser sends, then
 * scrypt-hashed before it is stored - the DB never holds a recoverable secret.
 *
 * Existing users are left untouched unless SEED_FORCE=true, which refreshes
 * the password.
 */
export default defineNitroPlugin(() => {
    const username = process.env.SEED_USER
    const password = process.env.SEED_PASSWORD
    if (!username || !password) {
        return
    }

    try {
        const store = getUserStore()
        const update = process.env.SEED_FORCE === 'true'
        const { created } = store.ensureUser(username, sha256Hex(password), { update })
        if (created) {
            console.log(`[freeleaf] seeded user "${username}" (db: ${getUsersDbPath()})`)
        } else if (update) {
            console.log(`[freeleaf] refreshed password for user "${username}"`)
        }
    } catch (error) {
        console.error('[freeleaf] failed to seed user:', error)
    }
})
