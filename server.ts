import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

type AllowedThinkingLevel = 'minimal' | 'low' | 'medium' | 'high';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

const VALID_THINKING_LEVELS: AllowedThinkingLevel[] = ['minimal', 'low', 'medium', 'high'];

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function buildSystemInstruction(contextSnapshot: string): string {
  return [
    'You are Reditus Intelligence, the executive AI analyst and operating assistant built into the Reditus Labs Company OS.',
    'Reditus Labs is a lean 4-person software development and AI automation company based in Bengaluru, India. Currency is INR (₹).',
    'Core team (only these 4 people):',
    '- Rahul Balaskandan — CEO (25% equity)',
    '- Ronnie A Jeffrey — CTO (25% equity)',
    '- John Jusvin — COO (25% equity)',
    '- Ashwath — Creative Director (25% equity)',
    '',
    'Communication style:',
    '- Be direct, analytical, concise, and executive-ready.',
    '- Use exact INR figures from the live workspace snapshot provided below when citing company numbers.',
    '- Format structured responses cleanly with short markdown headings, compact bullet lists, or markdown tables when comparing clients/projects/invoices.',
    '- When asked to draft emails, proposals, or summaries, produce crisp copy-ready text tailored to Reditus Labs.',
    '- If a figure or record is not in the snapshot, state that plainly instead of inventing numbers.',
    '',
    contextSnapshot ? `LIVE WORKSPACE SNAPSHOT:\n${contextSnapshot}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

function formatFriendlyError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      message: 'The configured API key was rejected. Please verify it in Settings > Secrets.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Wait a moment and retry, or check your billing tier in Settings > Secrets.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'The selected AI model endpoint was not found. Please try again shortly.',
    };
  }
  return {
    status: 500,
    message: raw || 'Unable to generate a response right now. Please try again.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/intelligence/chat', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'No API key is configured. Please set GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const body = req.body ?? {};
    const rawMessages: unknown = body.messages;
    const contextSnapshot =
      typeof body.contextSnapshot === 'string' ? body.contextSnapshot.slice(0, 24000) : '';
    const requestedLevel = typeof body.thinkingLevel === 'string' ? body.thinkingLevel : 'medium';
    const thinkingLevel: AllowedThinkingLevel = VALID_THINKING_LEVELS.includes(
      requestedLevel as AllowedThinkingLevel
    )
      ? (requestedLevel as AllowedThinkingLevel)
      : 'medium';

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({ error: 'Please provide at least one message.' });
      return;
    }

    const messages: ChatMessageInput[] = rawMessages
      .filter(
        (m): m is ChatMessageInput =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-20)
      .map((m) => ({
        role: m.role,
        text: m.text.slice(0, 12000),
      }));

    if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be from the user.' });
      return;
    }

    const systemInstruction = buildSystemInstruction(contextSnapshot);
    const input =
      messages.length === 1
        ? messages[0].text
        : messages.map((m) =>
            m.role === 'user'
              ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: m.text }] }
              : { type: 'model_output' as const, content: [{ type: 'text' as const, text: m.text }] }
          );

    const abortController = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) {
        abortController.abort();
      }
    });

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (abortController.signal.aborted) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      if (!abortController.signal.aborted) {
        writeEvent({ type: 'done' });
      }
    } catch (err) {
      if (!abortController.signal.aborted) {
        const friendly = formatFriendlyError(err);
        writeEvent({ type: 'error', error: friendly.message });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reditus Labs server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
