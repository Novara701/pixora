import * as fs from "node:fs/promises";
import * as path from "node:path";

export const DATA_DIR = path.join(process.cwd(), "src/data");

function uuidv4(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function ensureDataDir() {
  try {
    fs.mkdir(DATA_DIR, { recursive: true });
  } catch {
    // directory may already exist
  }
}

export function dataFile(name: string) {
  return path.join(DATA_DIR, `${name}.json`);
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(file: string, data: T): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  await fs.rename(tmp, file);
}

type Idable = { id?: string; createdAt?: string; updatedAt?: string };

export class JsonRepository<T extends Idable> {
  private file: string;
  private memory: Map<string, T> = new Map();
  private loaded = false;

  constructor(entity: string) {
    this.file = dataFile(entity);
  }

  private async load(): Promise<void> {
    if (this.loaded) return;
    const list = (await readJson<T[]>(this.file, [])) as T[];
    this.memory = new Map(list.map((item) => [item.id!, item]));
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await writeJson(this.file, Array.from(this.memory.values()));
  }

  async findAll(): Promise<T[]> {
    await this.load();
    return Array.from(this.memory.values()).sort(
      (a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""),
    );
  }

  async findById(id: string): Promise<T | null> {
    await this.load();
    return this.memory.get(id) ?? null;
  }

  async create(input: Omit<T, "id" | "createdAt" | "updatedAt"> & { id?: string }): Promise<T> {
    await this.load();
    const id = input.id ?? uuidv4();
    const now = new Date().toISOString();
    const item = { ...input, id, createdAt: now, updatedAt: now } as T;
    this.memory.set(id, item);
    await this.persist();
    return item;
  }

  async update(id: string, patch: Partial<T>): Promise<T | null> {
    await this.load();
    const existing = this.memory.get(id);
    if (!existing) return null;
    const now = new Date().toISOString();
    const updated = { ...existing, ...patch, id, updatedAt: now } as T;
    this.memory.set(id, updated);
    await this.persist();
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    await this.load();
    const had = this.memory.delete(id);
    if (had) await this.persist();
    return had;
  }

  async findBy(filter: (item: T) => boolean): Promise<T[]> {
    await this.load();
    return Array.from(this.memory.values()).filter(filter).sort(
      (a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""),
    );
  }

  async findOneBy(filter: (item: T) => boolean): Promise<T | null> {
    await this.load();
    for (const item of this.memory.values()) {
      if (filter(item)) return item;
    }
    return null;
  }

  async count(): Promise<number> {
    await this.load();
    return this.memory.size;
  }

  async replaceAll(items: T[]): Promise<void> {
    await this.load();
    this.memory = new Map(items.map((item) => [item.id!, item]));
    await this.persist();
  }
}

export const repo = {
  users: new JsonRepository<UserType>("users"),
  generations: new JsonRepository<GenerationType>("generations"),
  creditTransactions: new JsonRepository<CreditTransactionType>("credit_transactions"),
  creditAccounts: new JsonRepository<CreditAccountType>("credit_accounts"),
  projects: new JsonRepository<ProjectType>("projects"),
  providerConfigs: new JsonRepository<ProviderConfigType>("provider_configs"),
};

import type { User } from "@/types";
import type { Generation } from "@/types";
import type { CreditTransaction } from "@/types";
import type { CreditAccount } from "@/types";
import type { Project } from "@/types";
import type { ProviderConfig } from "@/types";

type UserType = User;
type GenerationType = Generation;
type CreditTransactionType = CreditTransaction;
type CreditAccountType = CreditAccount;
type ProjectType = Project;
type ProviderConfigType = ProviderConfig;
