export interface TuyaDevice {
  devId: string;
  localKey: string;
  name: string;
  homeName?: string;
  category?: string;
  productId?: string;
  uuid?: string;
  protocolVersion?: string;
  firmwareVersion?: string;
  isOnline?: boolean;
  isShared?: boolean;
}

interface RawModuleEntry {
  pv?: unknown;
  verSw?: unknown;
  isOnline?: unknown;
}

interface RawDevice {
  devId?: unknown;
  id?: unknown;
  localKey?: unknown;
  name?: unknown;
  productId?: unknown;
  uuid?: unknown;
  isShare?: unknown;
  moduleMap?: {
    wifi?: RawModuleEntry;
    mcu?: RawModuleEntry;
  };
}

interface RawProduct {
  id?: unknown;
  category?: unknown;
}

interface RawHomePayload {
  deviceRespBeen?: unknown;
  deviceRespBean?: unknown;
  deviceRespShareList?: unknown;
  productBeen?: unknown;
  homeResponseBean?: {
    name?: unknown;
  };
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function mapRawDevice(
  raw: RawDevice,
  productCategories: Map<string, string>,
  homeName?: string
): TuyaDevice | null {
  const devId = asNonEmptyString(raw.devId) ?? asNonEmptyString(raw.id);
  const localKey = asNonEmptyString(raw.localKey);

  if (!devId || !localKey) {
    return null;
  }

  const productId = asNonEmptyString(raw.productId);
  const wifi = raw.moduleMap?.wifi;
  const mcu = raw.moduleMap?.mcu;

  const isOnline =
    typeof wifi?.isOnline === 'boolean'
      ? wifi.isOnline
      : typeof mcu?.isOnline === 'boolean'
        ? mcu.isOnline
        : undefined;

  return {
    devId,
    localKey,
    name: asNonEmptyString(raw.name) ?? devId,
    homeName,
    category: productId ? productCategories.get(productId) : undefined,
    productId,
    uuid: asNonEmptyString(raw.uuid),
    protocolVersion: asNonEmptyString(wifi?.pv),
    firmwareVersion: asNonEmptyString(wifi?.verSw) ?? asNonEmptyString(mcu?.verSw),
    isOnline,
    isShared: typeof raw.isShare === 'boolean' ? raw.isShare : undefined,
  };
}

function extractFromPayload(payload: unknown, byDevId: Map<string, TuyaDevice>): void {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return;
  }

  const data = payload as RawHomePayload;
  const productCategories = new Map<string, string>();

  if (Array.isArray(data.productBeen)) {
    for (const entry of data.productBeen) {
      if (entry && typeof entry === 'object') {
        const product = entry as RawProduct;
        const id = asNonEmptyString(product.id);
        const category = asNonEmptyString(product.category);
        if (id && category) {
          productCategories.set(id, category);
        }
      }
    }
  }

  const homeName = asNonEmptyString(data.homeResponseBean?.name);
  const deviceLists = [data.deviceRespBeen, data.deviceRespBean, data.deviceRespShareList];

  for (const list of deviceLists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const mapped = mapRawDevice(item as RawDevice, productCategories, homeName);
      if (mapped && !byDevId.has(mapped.devId)) {
        byDevId.set(mapped.devId, mapped);
      }
    }
  }
}

/**
 * Parst eine Tuya/Smart-Life preferences*.xml lokal im Browser und extrahiert alle gefundenen Geräte.
 */
export function parseTuyaPreferencesXml(xmlText: string): TuyaDevice[] {
  const trimmed = xmlText.trim();
  if (!trimmed) {
    throw new Error('Die Datei ist leer.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'text/xml');

  if (doc.querySelector('parsererror')) {
    throw new Error('Ungültiges XML-Format. Bitte eine gültige Tuya/Smart-Life preferences.xml wählen.');
  }

  const stringTags = Array.from(doc.getElementsByTagName('string'));
  if (stringTags.length === 0) {
    throw new Error('Keine <string>-Einträge in der XML-Datei gefunden.');
  }

  const byDevId = new Map<string, TuyaDevice>();

  // Primär s_home_data* auswerten, danach weitere JSON-Blöcke als Fallback
  const sortedTags = [...stringTags].sort((a, b) => {
    const aName = a.getAttribute('name') ?? '';
    const bName = b.getAttribute('name') ?? '';
    const aIsHome = aName.startsWith('s_home_data') ? 0 : 1;
    const bIsHome = bName.startsWith('s_home_data') ? 0 : 1;
    return aIsHome - bIsHome;
  });

  for (const tag of sortedTags) {
    const content = tag.textContent?.trim();
    if (!content || (!content.startsWith('{') && !content.startsWith('['))) {
      continue;
    }

    try {
      const parsed: unknown = JSON.parse(content);
      extractFromPayload(parsed, byDevId);
    } catch {
      // Nicht-JSON-Strings überspringen
    }
  }

  return Array.from(byDevId.values());
}
