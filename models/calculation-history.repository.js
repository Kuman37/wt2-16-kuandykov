import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataDirectory = path.join(projectRoot, 'data');
const historyFile = path.join(dataDirectory, 'history.json');
let writeQueue = Promise.resolve();

export class CorruptedHistoryError extends Error {
  constructor() {
    super('Stored calculation history is corrupted');
    this.name = 'CorruptedHistoryError';
    this.status = 500;
  }
}

async function readAll() {
  try {
    const raw = await fs.readFile(historyFile, 'utf8');
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries)) throw new CorruptedHistoryError();
    return entries;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await fs.mkdir(dataDirectory, { recursive: true });
      await fs.writeFile(historyFile, '[]\n', 'utf8');
      return [];
    }
    if (error instanceof SyntaxError || error instanceof CorruptedHistoryError) {
      throw new CorruptedHistoryError();
    }
    throw error;
  }
}

async function writeAll(entries) {
  await fs.mkdir(dataDirectory, { recursive: true });
  const temporaryFile = `${historyFile}.tmp`;
  await fs.writeFile(temporaryFile, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
  await fs.rename(temporaryFile, historyFile);
}

function enqueueWrite(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

export async function getHistory(limit = 20) {
  const entries = await readAll();
  return entries.reverse().slice(0, limit);
}

export function appendHistory({ input, result }) {
  return enqueueWrite(async () => {
    const entries = await readAll();
    const entry = {
      id: crypto.randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString(),
    };
    entries.push(entry);
    await writeAll(entries);
    return entry;
  });
}

export function clearHistory() {
  return enqueueWrite(() => writeAll([]));
}
