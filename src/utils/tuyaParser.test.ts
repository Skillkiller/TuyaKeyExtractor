// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { parseTuyaPreferencesXml } from './tuyaParser';
import { formatDevicesAsTxt } from './exporters';

function encodeXmlText(json: unknown): string {
  return JSON.stringify(json)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

describe('parseTuyaPreferencesXml', () => {
  it('extrahiert Geräte, Produktkategorie, Protokollversion und Zuhause aus s_home_data', () => {
    const payload = {
      deviceRespBeen: [
        {
          devId: 'dev_001',
          localKey: 'key_secret_123',
          name: 'Wohnzimmer Lampe',
          productId: 'prod_abc',
          uuid: 'uuid_xyz',
          isShare: false,
          moduleMap: {
            wifi: { pv: '2.3', verSw: '3.0.22', isOnline: true },
            mcu: { verSw: '1.0.0', isOnline: true },
          },
        },
      ],
      productBeen: [{ id: 'prod_abc', category: 'fwd' }],
      homeResponseBean: { name: 'Mein Zuhause' },
    };

    const xml = `<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map>
  <boolean name="some_flag" value="true" />
  <string name="s_home_data123">${encodeXmlText(payload)}</string>
</map>`;

    const devices = parseTuyaPreferencesXml(xml);
    expect(devices).toHaveLength(1);
    expect(devices[0]).toEqual({
      devId: 'dev_001',
      localKey: 'key_secret_123',
      name: 'Wohnzimmer Lampe',
      homeName: 'Mein Zuhause',
      category: 'fwd',
      productId: 'prod_abc',
      uuid: 'uuid_xyz',
      protocolVersion: '2.3',
      firmwareVersion: '3.0.22',
      isOnline: true,
      isShared: false,
    });
  });

  it('dedupliziert Geräte anhand devId und unterstützt deviceRespShareList', () => {
    const payload = {
      deviceRespBeen: [{ devId: 'dev_1', localKey: 'k1', name: 'Erstes' }],
      deviceRespShareList: [
        { devId: 'dev_1', localKey: 'k1', name: 'Duplikat' },
        { devId: 'dev_2', localKey: 'k2', name: 'Geteilt', isShare: true },
      ],
    };

    const xml = `<map><string name="s_home_data99">${encodeXmlText(payload)}</string></map>`;
    const devices = parseTuyaPreferencesXml(xml);

    expect(devices.map((d) => d.devId)).toEqual(['dev_1', 'dev_2']);
    expect(devices[0].name).toBe('Erstes');
    expect(devices[1].isShared).toBe(true);
  });

  it('wirft bei leerem Input oder ungültigem XML eine verständliche Fehlermeldung', () => {
    expect(() => parseTuyaPreferencesXml('   ')).toThrow('Die Datei ist leer.');
    expect(() => parseTuyaPreferencesXml('<map><unclosed></map>')).toThrow('Ungültiges XML-Format');
  });
});

describe('formatDevicesAsTxt', () => {
  it('erzeugt ein schlichtes, leicht parsbares Blockformat', () => {
    const txt = formatDevicesAsTxt([
      {
        devId: 'dev_001',
        localKey: 'key_001',
        name: 'Nachttischlampe',
        protocolVersion: '2.3',
        category: 'fwd',
        homeName: 'Zuhause',
      },
      {
        devId: 'dev_002',
        localKey: 'key_002',
        name: 'Steckdose',
      },
    ]);

    expect(txt).toBe(
      [
        'Name: Nachttischlampe',
        'Device ID: dev_001',
        'Local Key: key_001',
        'Protocol: 2.3',
        'Category: fwd',
        'Home: Zuhause',
        '',
        'Name: Steckdose',
        'Device ID: dev_002',
        'Local Key: key_002',
      ].join('\n')
    );
  });
});
