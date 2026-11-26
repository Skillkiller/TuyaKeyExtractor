import type { TuyaDevice } from './tuyaParser';

/**
 * Formats extracted devices into a minimal, easy-to-parse key-value block format.
 */
export function formatDevicesAsTxt(devices: TuyaDevice[]): string {
  return devices
    .map((device) =>
      [
        `Name: ${device.name}`,
        `Device ID: ${device.devId}`,
        `Local Key: ${device.localKey}`,
      ].join('\n')
    )
    .join('\n\n');
}

/**
 * Triggers a purely client-side download of the extracted devices as a .txt file.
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
