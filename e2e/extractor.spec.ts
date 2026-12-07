import fs from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const SAMPLE_FIXTURE = path.resolve('e2e/fixtures/sample-preferences.xml');
const EMPTY_FIXTURE = path.resolve('e2e/fixtures/empty-devices.xml');
const SINGLE_FIXTURE = path.resolve('e2e/fixtures/single-device.xml');
const MANY_FIXTURE = path.resolve('e2e/fixtures/many-devices.xml');
const NON_TUYA_FIXTURE = path.resolve('e2e/fixtures/non-tuya.xml');

test('extracts devices locally, copies keys without layout shift, filters, and exports TXT', async ({
  page,
  context,
  browserName,
}) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('http://localhost:4173')) {
      externalRequests.push(url);
    }
  });

  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  } else {
    await page.addInitScript(() => {
      const copied: string[] = [];
      (window as unknown as { __copiedValues: string[] }).__copiedValues = copied;
      Object.defineProperty(Navigator.prototype, 'clipboard', {
        get: () => ({
          writeText: async (text: string) => {
            copied.push(text);
          },
        }),
        configurable: true,
      });
    });
  }

  await page.goto('/');

  await expect(page.locator('#app-version')).toHaveText(/^v\d+\.\d+\.\d+ \([0-9a-f]+\)$/);

  // Upload anonymized preferences XML
  await page.locator('input[type="file"]').setInputFiles(SAMPLE_FIXTURE);

  await expect(page.getByText('3 / 3 devices')).toBeVisible();
  await expect(page.getByText('Living Room Lamp')).toBeVisible();
  await expect(page.getByText('Desk Smart Plug')).toBeVisible();
  await expect(page.getByText('Hallway IR Hub')).toBeVisible();
  await expect(page.getByText('aB3{>K9mPq2!xR7[')).toBeVisible();

  // Copy button turns green, shows "Copied", and keeps constant width
  const firstKeyCopyBtn = page.locator('tbody tr').first().getByTitle('Copy Local Key');

  const boxBefore = await firstKeyCopyBtn.boundingBox();
  await firstKeyCopyBtn.click();
  await expect(firstKeyCopyBtn).toHaveText('Copied');
  await expect(firstKeyCopyBtn).toHaveClass(/copy-btn--copied/);

  const boxAfter = await firstKeyCopyBtn.boundingBox();
  expect(boxBefore?.width).toBeCloseTo(boxAfter?.width ?? 0, 1);

  if (browserName === 'chromium') {
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboardText).toBe('aB3{>K9mPq2!xR7[');
  } else {
    const copiedValues = await page.evaluate(
      () => (window as unknown as { __copiedValues: string[] }).__copiedValues
    );
    expect(copiedValues).toEqual(['aB3{>K9mPq2!xR7[']);
  }

  // Filter devices
  const searchInput = page.getByPlaceholder('Search');
  await searchInput.fill('Smart Plug');
  await expect(page.getByText('1 / 3 devices')).toBeVisible();
  await searchInput.fill('');
  await expect(page.getByText('3 / 3 devices')).toBeVisible();

  // Export TXT and verify block format
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export .txt' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('tuya-keys.txt');
  const downloadPath = await download.path();
  expect(downloadPath).not.toBeNull();

  const txtContent = await fs.readFile(downloadPath!, 'utf-8');
  expect(txtContent).toBe(
    [
      'Name: Living Room Lamp',
      'Device ID: bf1a2b3c4d5e6f7a8b9c01',
      'Local Key: aB3{>K9mPq2!xR7[',
      '',
      'Name: Desk Smart Plug',
      'Device ID: bf2b3c4d5e6f7a8b9c02d3',
      'Local Key: 9VzM*OGF*eE2+4j]',
      '',
      'Name: Hallway IR Hub',
      'Device ID: bf3c4d5e6f7a8b9c03d4e5',
      "Local Key: *RQL7'LRqhN4s*MY",
    ].join('\n')
  );

  // Privacy check: zero external requests made
  expect(externalRequests).toEqual([]);
});

test('shows clear error when XML has zero devices', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(EMPTY_FIXTURE);

  await expect(page.getByRole('alert')).toContainText(
    'no Tuya devices with a Local Key were found'
  );
  await expect(page.locator('table')).toHaveCount(0);
});

test('handles a single device and exports a single TXT block', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(SINGLE_FIXTURE);

  await expect(page.getByText('1 / 1 devices')).toBeVisible();
  await expect(page.getByText('Studio Desk Light')).toBeVisible();
  await expect(page.getByText('s1nG!eKey#99xZ?(')).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export .txt' }).click(),
  ]);
  const txtContent = await fs.readFile((await download.path())!, 'utf-8');
  expect(txtContent).toBe(
    [
      'Name: Studio Desk Light',
      'Device ID: bf90000000000000000001',
      'Local Key: s1nG!eKey#99xZ?(',
    ].join('\n')
  );
});

test('handles many devices (50), filters, keeps footer below table, and exports all 50 blocks', async ({
  page,
}) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(MANY_FIXTURE);

  await expect(page.getByText('50 / 50 devices')).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(50);

  // Footer stays below the table without overlapping
  const tableBox = await page.locator('table').boundingBox();
  const footerBox = await page.locator('footer').boundingBox();
  expect(footerBox!.y).toBeGreaterThanOrEqual((tableBox?.y ?? 0) + (tableBox?.height ?? 0));

  // Filter down to a single device
  const searchInput = page.getByPlaceholder('Search');
  await searchInput.fill('Smart Device 42');
  await expect(page.getByText('1 / 50 devices')).toBeVisible();
  await expect(page.locator('tbody tr')).toHaveCount(1);

  // Clear filter and export all 50
  await searchInput.fill('');
  await expect(page.getByText('50 / 50 devices')).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export .txt' }).click(),
  ]);
  const txtContent = await fs.readFile((await download.path())!, 'utf-8');
  const blocks = txtContent.split('\n\n');
  expect(blocks).toHaveLength(50);
  expect(blocks[0]).toContain('Name: Smart Device 01');
  expect(blocks[49]).toContain('Name: Smart Device 50');
});

test('shows error for invalid XML and clears previous devices', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(SINGLE_FIXTURE);
  await expect(page.getByText('Studio Desk Light')).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'broken.xml',
    mimeType: 'text/xml',
    buffer: Buffer.from('<map><unclosed></map>', 'utf-8'),
  });

  await expect(page.getByRole('alert')).toContainText('Invalid XML format');
  await expect(page.locator('table')).toHaveCount(0);
});

test('resets UI state and allows uploading another file', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(SAMPLE_FIXTURE);
  await expect(page.getByText('3 / 3 devices')).toBeVisible();

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page.locator('table')).toHaveCount(0);
  await expect(page.getByText('Drop preferences.xml here or click to browse')).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles(SINGLE_FIXTURE);
  await expect(page.getByText('1 / 1 devices')).toBeVisible();
  await expect(page.getByText('Studio Desk Light')).toBeVisible();
});

test('supports drag and drop onto the dropzone', async ({ page }) => {
  await page.goto('/');
  const xmlContent = await fs.readFile(SINGLE_FIXTURE, 'utf-8');

  const dataTransfer = await page.evaluateHandle((content) => {
    const dt = new DataTransfer();
    const file = new File([content], 'dropped-preferences.xml', { type: 'text/xml' });
    dt.items.add(file);
    return dt;
  }, xmlContent);

  const dropzone = page.locator('.dropzone');
  await dropzone.dispatchEvent('dragover', { dataTransfer });
  await dropzone.dispatchEvent('drop', { dataTransfer });

  await expect(page.getByText('Loaded file: dropped-preferences.xml')).toBeVisible();
  await expect(page.getByText('Studio Desk Light')).toBeVisible();
});

test('filters by Device ID or Local Key and exports only filtered devices', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(SAMPLE_FIXTURE);

  const searchInput = page.getByPlaceholder('Search');
  await searchInput.fill('bf2b3c4d5e6f7a8b9c02d3');
  await expect(page.getByText('1 / 3 devices')).toBeVisible();
  await expect(page.getByText('Desk Smart Plug')).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export .txt' }).click(),
  ]);
  const txtContent = await fs.readFile((await download.path())!, 'utf-8');
  expect(txtContent).toBe(
    [
      'Name: Desk Smart Plug',
      'Device ID: bf2b3c4d5e6f7a8b9c02d3',
      'Local Key: 9VzM*OGF*eE2+4j]',
    ].join('\n')
  );
});

test('shows clear error for valid XML that is not a Tuya preferences file', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(NON_TUYA_FIXTURE);

  await expect(page.getByRole('alert')).toContainText('No <string> entries found in the XML file.');
  await expect(page.locator('table')).toHaveCount(0);
});

test('warns during drag when file MIME metadata is not XML', async ({ page }) => {
  await page.goto('/');

  const dataTransfer = await page.evaluateHandle(() => {
    const dt = new DataTransfer();
    const file = new File(['png-bytes'], 'photo.png', { type: 'image/png' });
    dt.items.add(file);
    return dt;
  });

  const dropzone = page.locator('.dropzone');
  await dropzone.dispatchEvent('dragover', { dataTransfer });

  await expect(dropzone).toContainText('Not an XML file');
  await expect(dropzone).toContainText('Please drop a .xml file');
});

test('shows How to use collapsible open by default before upload and hides it once a file is loaded', async ({
  page,
}) => {
  await page.goto('/');

  const summary = page.getByText('How to use');
  await expect(summary).toBeVisible();
  await expect(page.getByText('3.6.1', { exact: true })).toBeVisible();

  await summary.click();
  await expect(page.getByText('3.6.1', { exact: true })).toBeHidden();

  await page.locator('input[type="file"]').setInputFiles(SINGLE_FIXTURE);
  await expect(summary).toHaveCount(0);
});
