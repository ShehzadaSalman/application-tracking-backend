import { Hono } from 'hono';
import { requireAuth, requireRole } from '../auth/auth.middleware.js';
import { application } from '../db/schema.js';
import { db } from '../db/index.js';
import { eq } from 'drizzle-orm';
import { createApplicationSchema } from '../validations/route.schemas.js';
import { zValidator } from '@hono/zod-validator';
const applications = new Hono();
applications.get('/', requireAuth, async (c) => {
    const { userId } = c.get('user');
    const applicationList = db.select().from(application).where(eq(application.userId, userId)).all();
    return c.json(applicationList);
});
applications.post('/', requireAuth, zValidator('json', createApplicationSchema), async (c) => {
    const { userId } = c.get('user');
    const { company, role, status } = c.req.valid('json');
    db.insert(application).values({ userId, company, role, ...(status && { status }) }).run();
    return c.json({ message: `Creating application for user ${userId}` }, 201);
});
// protected — admin only
applications.get('/all', requireAuth, requireRole('admin'), async (c) => {
    const allApplications = db.select().from(application).all();
    return c.json(allApplications);
});
export default applications;
