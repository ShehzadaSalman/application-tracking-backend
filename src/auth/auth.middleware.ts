import { createMiddleware } from 'hono/factory'
import jwt from 'jsonwebtoken'

const JWT_SECRET = process.env.JWT_SECRET ?? 'your_jwt_secret'

type JwtPayload = {
    userId: number
    role: string
}

declare module 'hono' {
    interface ContextVariableMap {
        user: JwtPayload
    }
}

export const requireAuth = createMiddleware(async (c, next) => {
    const authHeader = c.req.header('Authorization')

    if (!authHeader?.startsWith('Bearer ')) {
        return c.json({ error: 'Missing or malformed Authorization header' }, 401)
    }

    const token = authHeader.slice(7)

    try {
        const payload = jwt.verify(token, JWT_SECRET) as JwtPayload
        c.set('user', payload)
        await next()
    } catch {
        return c.json({ error: 'Invalid or expired token' }, 401)
    }
})

export const requireRole = (role: string) =>
    createMiddleware(async (c, next) => {
        const user = c.get('user')
        if (user.role !== role) {
            return c.json({ error: 'Forbidden' }, 403)
        }
        await next()
    })
