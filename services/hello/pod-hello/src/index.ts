import express, { type Request, type Response } from 'express'
import crypto from 'node:crypto'
import config from './config'

const app = express()
app.use(express.json())

app.get('/api/v1/health', (_req: Request, res: Response) => {
  res.json({ ok: true })
})

app.post('/api/v1/echo', (req: Request, res: Response) => {
  const message = typeof req.body?.message === 'string' ? req.body.message : undefined

  res.json({
    id: crypto.randomUUID(),
    serverTimestamp: new Date().toISOString(),
    received: { message }
  })
})

app.listen(config.Port, () => {
  // eslint-disable-next-line no-console
  console.log(`pod-hello listening on :${config.Port}`)
})


