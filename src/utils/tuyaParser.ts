export interface TuyaDevice {
  devId: string;
  localKey: string;
  name: string;
}

interface RawDevice {
  devId?: unknown;
  id?: unknown;
  localKey?: unknown;
  name?: unknown;
}

interface RawHomePayload {
  deviceRespBeen?: unknown;
  deviceRespBean?: unknown;
  deviceRespShareList?: unknown;
}

function asNonEmptyString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}

function asNonEmptyRawString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function mapRawDevice(raw: RawDevice): TuyaDevice | null {
  const devId = asNonEmptyString(raw.devId) ?? asNonEmptyString(raw.id);
  const localKey = asNonEmptyRawString(raw.localKey);

  if (!devId || !localKey) {
    return null;
  }

  return {
    devId,
    localKey,
    name: asNonEmptyString(raw.name) ?? devId,
  };
}

function extractFromPayload(payload: unknown, byDevId: Map<string, TuyaDevice>): void {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return;
  }

  const data = payload as RawHomePayload;
  const deviceLists = [data.deviceRespBeen, data.deviceRespBean, data.deviceRespShareList];

  for (const list of deviceLists) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || typeof item !== 'object') continue;
      const mapped = mapRawDevice(item as RawDevice);
      if (mapped && !byDevId.has(mapped.devId)) {
        byDevId.set(mapped.devId, mapped);
      }
    }
  }
}

/**
 * Parses a Tuya/Smart Life preferences*.xml file locally in the browser.
 */
export function parseTuyaPreferencesXml(xmlText: string): TuyaDevice[] {
  const trimmed = xmlText.trim();
  if (!trimmed) {
    throw new Error('The selected file is empty.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(trimmed, 'text/xml');

  if (doc.querySelector('parsererror')) {
    throw new Error('Invalid XML format. Please select a valid Tuya/Smart Life preferences.xml file.');
  }

  const stringTags = Array.from(doc.getElementsByTagName('string'));
  if (stringTags.length === 0) {
    throw new Error('No <string> entries found in the XML file.');
  }

  const byDevId = new Map<string, TuyaDevice>();

  // Prioritize s_home_data* entries, then check remaining JSON strings as fallback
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
      // Skip non-JSON strings
    }
  }

  return Array.from(byDevId.values());
}
