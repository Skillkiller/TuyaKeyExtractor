import { useState } from 'react';
import type { TuyaDevice } from '../utils/tuyaParser';

interface DeviceTableProps {
  devices: TuyaDevice[];
}

export function DeviceTable({ devices }: DeviceTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyValue = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1500);
    } catch {
      // Clipboard API ggf. blockiert
    }
  };

  if (devices.length === 0) {
    return <p className="empty-state">Keine passenden Geräte gefunden.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="device-table">
        <thead>
          <tr>
            <th>Gerät</th>
            <th>Device ID</th>
            <th>Local Key</th>
            <th>Fakten</th>
          </tr>
        </thead>
        <tbody>
          {devices.map((device) => {
            const devCopyKey = `${device.devId}:devId`;
            const keyCopyKey = `${device.devId}:localKey`;

            return (
              <tr key={device.devId}>
                <td>
                  <div className="device-name">{device.name}</div>
                  {device.homeName && <div className="device-home">{device.homeName}</div>}
                </td>
                <td>
                  <div className="code-cell">
                    <code>{device.devId}</code>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => void copyValue(devCopyKey, device.devId)}
                      title="Device ID kopieren"
                    >
                      {copiedId === devCopyKey ? 'Kopiert' : 'Copy'}
                    </button>
                  </div>
                </td>
                <td>
                  <div className="code-cell">
                    <code>{device.localKey}</code>
                    <button
                      type="button"
                      className="copy-btn"
                      onClick={() => void copyValue(keyCopyKey, device.localKey)}
                      title="Local Key kopieren"
                    >
                      {copiedId === keyCopyKey ? 'Kopiert' : 'Copy'}
                    </button>
                  </div>
                </td>
                <td>
                  <div className="facts">
                    {device.protocolVersion && (
                      <span className="badge" title="Tuya Protokollversion">
                        v{device.protocolVersion}
                      </span>
                    )}
                    {device.category && (
                      <span className="badge" title="Gerätekategorie">
                        {device.category}
                      </span>
                    )}
                    {device.firmwareVersion && (
                      <span className="badge" title="Firmware-Version">
                        FW {device.firmwareVersion}
                      </span>
                    )}
                    {device.isOnline !== undefined && (
                      <span
                        className={`badge ${device.isOnline ? 'badge--online' : 'badge--offline'}`}
                      >
                        {device.isOnline ? 'Online' : 'Offline'}
                      </span>
                    )}
                    {device.isShared && <span className="badge">Geteilt</span>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
