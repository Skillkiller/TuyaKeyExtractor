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
      // Clipboard API may be unavailable
    }
  };

  if (devices.length === 0) {
    return <p className="empty-state">No matching devices found.</p>;
  }

  return (
    <div className="table-wrapper">
      <table className="device-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Device ID</th>
            <th>Local Key</th>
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
                </td>
                <td>
                  <div className="code-cell">
                    <code>{device.devId}</code>
                    <button
                      type="button"
                      className={`copy-btn ${copiedId === devCopyKey ? 'copy-btn--copied' : ''}`}
                      onClick={() => void copyValue(devCopyKey, device.devId)}
                      title="Copy Device ID"
                    >
                      {copiedId === devCopyKey ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </td>
                <td>
                  <div className="code-cell">
                    <code>{device.localKey}</code>
                    <button
                      type="button"
                      className={`copy-btn ${copiedId === keyCopyKey ? 'copy-btn--copied' : ''}`}
                      onClick={() => void copyValue(keyCopyKey, device.localKey)}
                      title="Copy Local Key"
                    >
                      {copiedId === keyCopyKey ? 'Copied' : 'Copy'}
                    </button>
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
