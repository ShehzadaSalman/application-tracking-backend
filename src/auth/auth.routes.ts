import { Hono } from 'hono'
import { db } from '../db/index.js'
import { user, refreshToken } from '../db/schema.js'
import bcrypt from 'bcryptjs'
import { eq } from 'drizzle-orm'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { authCredentialsSchema, refreshTokenSchema } from '../validations/route.schemas.js'
import { zValidator } from '@hono/zod-validator'
const auth = new Hono();

const JWT_SECRET = 'your_jwt_secret';
const ACCESS_TOKEN_EXPIRY = '8h';
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

function generateAccessToken(userId: number, role: string) {
    return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

function generateRefreshToken() {
    return crypto.randomBytes(64).toString('hex');
}

auth.post('/register', zValidator('json', authCredentialsSchema), async (c) => {
    const { email, password } = c.req.valid('json')

    const hashedPassword = await bcrypt.hash(password, 10)

    const existingUser = db.select().from(user).where(eq(user.email, email)).get()

    if (existingUser) {
        return c.json({ error: 'Email already in use' }, 400)
    }

    const newUser = db.insert(user).values({ email, password: hashedPassword }).returning().get()

    return c.json({ userId: newUser.id, email: newUser.email }, 201)
})


auth.post('/login', zValidator('json', authCredentialsSchema), async (c) => {
    
    const { email, password } = c.req.valid('json');

    const userData = db.select().from(user).where(eq(user.email, email)).get();

    if (!userData) {
        return c.json({ error: 'Invalid email or password' }, 401);
    }

    const isPasswordValid = await bcrypt.compare(password, userData.password);

    if (!isPasswordValid) {
        return c.json({ error: 'Invalid email or password' }, 401);
    }

    const accessToken = generateAccessToken(userData.id, userData.role);
    const rawRefreshToken = generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    db.insert(refreshToken).values({
        token: rawRefreshToken,
        userId: userData.id,
        expiresAt,
    }).run();

    return c.json({ accessToken, refreshToken: rawRefreshToken });
});

auth.post('/refresh', zValidator('json', refreshTokenSchema), async (c) => {
    const { refreshToken: token } = c.req.valid('json');

    const stored = db.select().from(refreshToken).where(eq(refreshToken.token, token)).get();

    if (!stored) {
        return c.json({ error: 'Invalid refresh token' }, 401);
    }

    if (stored.expiresAt < new Date()) {
        db.delete(refreshToken).where(eq(refreshToken.token, token)).run();
        return c.json({ error: 'Refresh token expired' }, 401);
    }

    const userData = db.select().from(user).where(eq(user.id, stored.userId)).get();

    if (!userData) {
        return c.json({ error: 'User not found' }, 401);
    }

    const accessToken = generateAccessToken(userData.id, userData.role);

    return c.json({ accessToken });
});

auth.post('/logout', zValidator('json', refreshTokenSchema), async (c) => {
    const { refreshToken: token } = c.req.valid('json');

    db.delete(refreshToken).where(eq(refreshToken.token, token)).run();

    return c.json({ message: 'Logged out successfully' });
});

export default auth;
