import { type AIProvider, type ProviderRegistryEntry, type ProviderType } from "@/lib/ai/provider";
import { repo } from "@/lib/db";

const providerClasses = new Map<string, new (config: { apiKey?: string | null; endpoint?: string | null }) => AIProvider>();

export function registerProvider(cls: new (config: { apiKey?: string | null; endpoint?: string | null }) => AIProvider) {
  // Instantiate temporarily to read the static id
  const tmp = new cls({});
  providerClasses.set(tmp.id, cls as any);
}

export function getRegisteredProviderIds(): string[] {
  return Array.from(providerClasses.keys());
}

async function loadConfigs(): Promise<Map<string, any>> {
  const rows = await repo.providerConfigs.findAll();
  return new Map(rows.map((r) => [r.id, r]));
}

export async function getProviders(): Promise<ProviderRegistryEntry[]> {
  const configs = await loadConfigs();
  const entries: ProviderRegistryEntry[] = [];
  for (const [id, cls] of providerClasses) {
    const cfg = configs.get(id) || { id, name: id, enabled: true, priority: 99, apiKeyConfigured: false, models: [] };
    try {
      const provider = new cls({ apiKey: cfg.apiKey ?? null, endpoint: cfg.endpoint ?? null });
      entries.push({
        provider,
        config: {
          id: provider.id,
          name: provider.name,
          type: provider.type,
          enabled: cfg.enabled ?? true,
          apiKeyConfigured: provider.apiKeyConfigured,
          priority: cfg.priority ?? 99,
          models: provider.models,
        },
      });
    } catch {
      // provider failed to instantiate; skip
    }
  }
  entries.sort((a, b) => a.config.priority - b.config.priority);
  return entries;
}

export async function getProvider(id: string): Promise<AIProvider | null> {
  const cls = providerClasses.get(id);
  if (!cls) return null;
  const configs = await loadConfigs();
  const cfg = configs.get(id);
  try {
    return new cls({ apiKey: cfg?.apiKey ?? null, endpoint: cfg?.endpoint ?? null });
  } catch {
    return null;
  }
}

export async function getProvidersByType(type: ProviderType): Promise<ProviderRegistryEntry[]> {
  const all = await getProviders();
  return all.filter((e) => e.config.type === type || e.config.type === "both");
}

export async function getBestProvider(type: ProviderType): Promise<AIProvider | null> {
  const entries = await getProvidersByType(type);
  const entry = entries.find((e) => e.config.enabled && e.config.apiKeyConfigured);
  return entry?.provider ?? null;
}

export async function updateProviderConfig(id: string, patch: { enabled?: boolean; priority?: number; apiKey?: string | null; endpoint?: string | null }) {
  let cfg = await repo.providerConfigs.findOneBy((c) => c.id === id);
  if (!cfg) {
    cfg = await repo.providerConfigs.create({ id, name: id, type: "both", enabled: true, priority: 99, apiKeyConfigured: false, models: [] });
  }
  await repo.providerConfigs.update(cfg.id, {
    ...(patch.enabled !== undefined ? { enabled: patch.enabled } : {}),
    ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
    ...(patch.apiKey !== undefined ? { apiKey: patch.apiKey } : {}),
    ...(patch.endpoint !== undefined ? { endpoint: patch.endpoint } : {}),
  });
}
