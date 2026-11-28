import { useEffect, useRef, useState } from 'react';
import type { TuyaDevice } from '../utils/tuyaParser';

interface DeviceTableProps {
  devices: TuyaDevice[];
}

export function DeviceTable({ devices }: DeviceTableProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copyValue = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
        timerRef.current = null;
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
                      aria-label={`Copy Device ID for ${device.name}`}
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
                      aria-label={`Copy Local Key for ${device.name}`}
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
