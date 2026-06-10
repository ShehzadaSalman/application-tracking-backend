import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { MiddlewareHandler } from 'hono'
import auth from './auth/auth.routes.js'
import applications from './applications/applications.route.js'
import { appLogger } from './logger.js'

const app = new Hono()


const requestLogger: MiddlewareHandler = async (c, next) => {
  const startedAt = Date.now()

  await next()

  appLogger.info(
    {
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - startedAt,
    },
    'request completed'
  )
}

app.use(requestLogger)

app.get('/', (c) => {
  return c.text('Hello Hono!')
})

app.route('/auth', auth)
app.route('/applications', applications);

app.notFound((c) => {
  return c.json({ error: 'Not found' }, 404)
})

app.onError((err, c) => {
  const status = err instanceof HTTPException ? err.status : 500

  appLogger.error(
    {
      err,
      status,
      method: c.req.method,
      path: c.req.path,
    },
    'request failed'
  )

  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status)
  }

  return c.json({ error: 'Internal server error' }, 500)
})


serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  appLogger.info(
    {
      port: info.port,
      url: `http://localhost:${info.port}`,
    },
    'server started'
  )
})
