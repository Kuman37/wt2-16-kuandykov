import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(projectRoot, 'data', 'tracks.json');

export class CorruptedDataError extends Error {
  constructor(message = 'Stored tracks data is corrupted') {
    super(message);
    this.name = 'CorruptedDataError';
    this.status = 500;
  }
}

let writeQueue = Promise.resolve();

function enqueue(task) {
  const next = writeQueue.then(task, task);
  writeQueue = next.catch(() => {});
  return next;
}

async function readAllRaw() {
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new CorruptedDataError();
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
      await fs.writeFile(DATA_FILE, '[]\n', 'utf8');
      return [];
    }
    if (err instanceof CorruptedDataError || err instanceof SyntaxError) {
      throw new CorruptedDataError();
    }
    throw err;
  }
}

async function writeAllRaw(items) {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
  await fs.rename(tempFile, DATA_FILE);
}

export async function findAll() {
  return readAllRaw();
}

export async function findById(id) {
  const items = await readAllRaw();
  return items.find((item) => item.id === id) ?? null;
}

export async function create(item) {
  return enqueue(async () => {
    const items = await readAllRaw();
    items.push(item);
    await writeAllRaw(items);
    return item;
  });
}

export async function updateById(id, patch) {
  return enqueue(async () => {
    const items = await readAllRaw();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;
    const updated = { ...items[index], ...patch };
    items[index] = updated;
    await writeAllRaw(items);
    return updated;
  });
}

export async function deleteById(id) {
  return enqueue(async () => {
    const items = await readAllRaw();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return false;
    items.splice(index, 1);
    await writeAllRaw(items);
    return true;
  });
}
