const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const HISTORY_FILE = path.join(DATA_DIR, 'history.json');

class CorruptedHistoryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CorruptedHistoryError';
  }
}

let queue = Promise.resolve();

function enqueue(task) {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

async function readHistoryRaw() {
  try {
    const content = await fs.readFile(HISTORY_FILE, 'utf8');
    if (!content.trim()) return [];
    const parsed = JSON.parse(content);
    if (!Array.isArray(parsed)) {
      throw new CorruptedHistoryError('History root must be an array');
    }
    return parsed;
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
      return [];
    }
    if (err instanceof SyntaxError || err instanceof CorruptedHistoryError) {
      throw new CorruptedHistoryError('Corrupted history.json');
    }
    throw err;
  }
}

async function getHistory(limit = 20) {
  const items = await readHistoryRaw();
  return [...items].reverse().slice(0, limit);
}

function appendHistory(entryData) {
  return enqueue(async () => {
    const items = await readHistoryRaw();
    const record = {
      id: crypto.randomUUID(),
      ...entryData,
      createdAt: new Date().toISOString(),
    };
    items.push(record);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(HISTORY_FILE, JSON.stringify(items, null, 2) + '\n', 'utf8');
    return record;
  });
}

function clearHistory() {
  return enqueue(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });
}

module.exports = {
  getHistory,
  appendHistory,
  clearHistory,
  CorruptedHistoryError,
};