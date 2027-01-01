import "server-only";

import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { createDefaultState } from "./catalog";

const dataFile = process.env.ADMIN_DATA_FILE
  ? path.resolve(process.env.ADMIN_DATA_FILE)
  : path.join(process.cwd(), ".data", "admin-panel.json");

let writeQueue = Promise.resolve();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

async function persist(state) {
  await fs.mkdir(path.dirname(dataFile), { recursive: true });
  const temporaryFile = `${dataFile}.${randomUUID()}.tmp`;
  await fs.writeFile(temporaryFile, JSON.stringify(state, null, 2), "utf8");
  await fs.rename(temporaryFile, dataFile);
}

function normalizeState(state) {
  const defaults = createDefaultState();
  return {
    ...defaults,
    ...state,
    providers: Array.isArray(state.providers) ? state.providers : defaults.providers,
    endpoints: Array.isArray(state.endpoints) ? state.endpoints : defaults.endpoints,
    profiles: Array.isArray(state.profiles) ? state.profiles : defaults.profiles,
    activity: Array.isArray(state.activity) ? state.activity : defaults.activity,
    settings: { ...defaults.settings, ...(state.settings || {}) },
  };
}

async function readStateUnsafe() {
  try {
    const contents = await fs.readFile(dataFile, "utf8");
    return normalizeState(JSON.parse(contents));
  } catch (error) {
    if (error.code !== "ENOENT") {
      throw new Error(`Konfigurasi admin tidak dapat dibaca: ${error.message}`);
    }
    const initialState = createDefaultState();
    await persist(initialState);
    return initialState;
  }
}

export async function readState() {
  return readStateUnsafe();
}

export async function mutateState(mutator) {
  const operation = writeQueue.then(async () => {
    const current = await readStateUnsafe();
    const draft = clone(current);
    const result = await mutator(draft);
    draft.updatedAt = new Date().toISOString();
    await persist(draft);
    return result === undefined ? draft : result;
  });
  // Keep the queue usable after a failed request.
  writeQueue = operation.catch(() => undefined);
  return operation;
}

export function getDataFileLocation() {
  return dataFile;
}
