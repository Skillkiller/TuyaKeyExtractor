import type { TuyaDevice } from './tuyaParser';

/**
 * Formatiert Geräte als simples, leicht parsbares Key-Value-Blockformat.
 */
export function formatDevicesAsTxt(devices: TuyaDevice[]): string {
  return devices
    .map((device) => {
      const lines = [
        `Name: ${device.name}`,
        `Device ID: ${device.devId}`,
        `Local Key: ${device.localKey}`,
      ];

      if (device.protocolVersion) lines.push(`Protocol: ${device.protocolVersion}`);
      if (device.category) lines.push(`Category: ${device.category}`);
      if (device.productId) lines.push(`Product ID: ${device.productId}`);
      if (device.homeName) lines.push(`Home: ${device.homeName}`);

      return lines.join('\n');
    })
    .join('\n\n');
}

/**
 * Löst einen rein lokalen Browser-Download der extrahierten Geräte als .txt-Datei aus.
 */
export function downloadTxtFile(devices: TuyaDevice[], filename = 'tuya-keys.txt'): void {
  const content = formatDevicesAsTxt(devices);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
