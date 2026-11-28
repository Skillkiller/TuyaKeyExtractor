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
  it('extracts name, devId, and localKey from s_home_data', () => {
    const payload = {
      deviceRespBeen: [
        {
          devId: 'dev_001',
          localKey: 'key_secret_123',
          name: 'Living Room Lamp',
          productId: 'prod_abc',
          uuid: 'uuid_xyz',
        },
      ],
    };

    const xml = `<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map>
  <boolean name="some_flag" value="true" />
  <string name="s_home_data123">${encodeXmlText(payload)}</string>
</map>`;

    const devices = parseTuyaPreferencesXml(xml);
    expect(devices).toEqual([
      {
        devId: 'dev_001',
        localKey: 'key_secret_123',
        name: 'Living Room Lamp',
      },
    ]);
  });

  it('deduplicates devices by devId and supports deviceRespShareList', () => {
    const payload = {
      deviceRespBeen: [{ devId: 'dev_1', localKey: 'k1', name: 'Primary' }],
      deviceRespShareList: [
        { devId: 'dev_1', localKey: 'k1', name: 'Duplicate' },
        { devId: 'dev_2', localKey: 'k2', name: 'Shared' },
      ],
    };

    const xml = `<map><string name="s_home_data99">${encodeXmlText(payload)}</string></map>`;
    const devices = parseTuyaPreferencesXml(xml);

    expect(devices).toEqual([
      { devId: 'dev_1', localKey: 'k1', name: 'Primary' },
      { devId: 'dev_2', localKey: 'k2', name: 'Shared' },
    ]);
  });

  it('throws clear errors for empty input or invalid XML', () => {
    expect(() => parseTuyaPreferencesXml('   ')).toThrow('The selected file is empty.');
    expect(() => parseTuyaPreferencesXml('<map><unclosed></map>')).toThrow('Invalid XML format');
  });

  it('handles upstream issue #9 and #10 edge-case localKeys (colons, dots, <, <<, {)', () => {
    const payload = {
      deviceRespBeen: [
        {
          devId: 'dev_issue9',
          localKey: 'D*QaYx<(K3Qsm=:d',
          name: 'Issue 9 Device',
        },
        {
          devId: 'dev_issue10_colon',
          localKey: 'abcL$:l%xyz12345',
          name: 'Issue 10 Colon Device',
        },
        {
          devId: 'dev_issue10_dot_lt',
          localKey: 'XH.YR?<<.-SVV{Z6',
          name: 'Issue 10 Dot/LT Device',
        },
      ],
    };

    const xml = `<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map>
  <string name="s_home_data210334897">${encodeXmlText(payload)}</string>
</map>`;

    const devices = parseTuyaPreferencesXml(xml);
    expect(devices).toEqual([
      { devId: 'dev_issue9', localKey: 'D*QaYx<(K3Qsm=:d', name: 'Issue 9 Device' },
      { devId: 'dev_issue10_colon', localKey: 'abcL$:l%xyz12345', name: 'Issue 10 Colon Device' },
      { devId: 'dev_issue10_dot_lt', localKey: 'XH.YR?<<.-SVV{Z6', name: 'Issue 10 Dot/LT Device' },
    ]);
  });

  it('preserves leading and trailing spaces in localKey without trimming', () => {
    const payload = {
      deviceRespBeen: [
        { devId: 'dev_space', localKey: ' key_with_space ', name: 'Space Key Device' },
      ],
    };

    const xml = `<map><string name="s_home_data1">${encodeXmlText(payload)}</string></map>`;
    expect(parseTuyaPreferencesXml(xml)).toEqual([
      { devId: 'dev_space', localKey: ' key_with_space ', name: 'Space Key Device' },
    ]);
  });
});

describe('formatDevicesAsTxt', () => {
  it('creates a minimal key-value block per device', () => {
    const txt = formatDevicesAsTxt([
      { devId: 'dev_001', localKey: 'key_001', name: 'Night Light' },
      { devId: 'dev_002', localKey: 'key_002', name: 'Smart Plug' },
    ]);

    expect(txt).toBe(
      [
        'Name: Night Light',
        'Device ID: dev_001',
        'Local Key: key_001',
        '',
        'Name: Smart Plug',
        'Device ID: dev_002',
        'Local Key: key_002',
      ].join('\n')
    );
  });
});
