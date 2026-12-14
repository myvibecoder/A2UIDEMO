import express from 'express';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {handleAction, handleChat, resetSession, welcome, type ActionPayload} from './agent.js';

const app = express();
app.use(express.json({limit: '256kb'}));

const sessionOf = (body: unknown) => {
  const id = (body as {sessionId?: unknown})?.sessionId;
  return typeof id === 'string' && /^[\w-]{8,64}$/.test(id) ? id : null;
};

app.post('/api/session', (req, res) => {
  const sessionId = sessionOf(req.body);
  if (!sessionId) return void res.status(400).json({error: 'sessionId required'});
  resetSession(sessionId);
  res.json(welcome(sessionId));
});

app.post('/api/chat', (req, res) => {
  const sessionId = sessionOf(req.body);
  const message = String(req.body?.message ?? '').slice(0, 500);
  if (!sessionId) return void res.status(400).json({error: 'sessionId required'});
  res.json(handleChat(sessionId, message));
});

app.post('/api/action', (req, res) => {
  const sessionId = sessionOf(req.body);
  const action = req.body?.action as ActionPayload | undefined;
  if (!sessionId || typeof action?.name !== 'string') return void res.status(400).json({error: 'sessionId and action.name required'});
  res.json(handleAction(sessionId, action));
});

// In production, serve the built client from ../../dist.
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
if (existsSync(dist)) {
  app.use(express.static(dist));
}

const port = Number(process.env.AGENT_PORT ?? 8787);
app.listen(port, () => console.log(`Travel agent listening on http://localhost:${port}`));
