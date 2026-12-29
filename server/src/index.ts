import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { createServer } from 'node:http';
import { corsOptions } from './config.js';
import { authRouter } from './routes/auth.js';
import { notesRouter } from './routes/notes.js';
import { messagesRouter } from './routes/messages.js';
import { callsRouter } from './routes/calls.js';
import { initSocket } from './socket.js';

const app = express();
const PORT = Number(process.env.PORT ?? 4000);

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRouter);
app.use('/api/notes', notesRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/calls', callsRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

const httpServer = createServer(app);
initSocket(httpServer);

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`API + sockets listening on port ${PORT}`);
});
