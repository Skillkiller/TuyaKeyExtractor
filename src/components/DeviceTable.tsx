import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, RotateCcw, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { downloadTxtFile } from '../utils/exporters';
import type { TuyaDevice } from '../utils/tuyaParser';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';

interface DeviceTableProps {
  devices: TuyaDevice[];
  onReset: () => void;
}

export function DeviceTable({ devices, onReset }: DeviceTableProps) {
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setSearch('');
  }, [devices]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const filteredDevices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return devices;

    return devices.filter((device) =>
      [device.name, device.devId, device.localKey].some((field) =>
        field.toLowerCase().includes(query)
      )
    );
  }, [devices, search]);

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

  return (
    <section className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 basis-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            className="pl-9"
            placeholder="Search"
            aria-label="Search devices"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-mono tabular-nums">
            {filteredDevices.length} / {devices.length} devices
          </Badge>
          <Button
            type="button"
            disabled={filteredDevices.length === 0}
            onClick={() => downloadTxtFile(filteredDevices)}
          >
            <Download />
            Export .txt
          </Button>
          <Button type="button" variant="outline" onClick={onReset}>
            <RotateCcw />
            Reset
          </Button>
        </div>
      </div>

      {filteredDevices.length === 0 ? (
        <Card className="py-10 text-center">
          <p className="text-sm text-muted-foreground">No matching devices found</p>
        </Card>
      ) : (
        <Card className="overflow-hidden py-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead>Name</TableHead>
                <TableHead>Device ID</TableHead>
                <TableHead>Local Key</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDevices.map((device) => {
                const devCopyKey = `${device.devId}:devId`;
                const keyCopyKey = `${device.devId}:localKey`;
                const isDevCopied = copiedId === devCopyKey;
                const isKeyCopied = copiedId === keyCopyKey;

                return (
                  <TableRow key={device.devId}>
                    <TableCell className="font-medium text-foreground">{device.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="rounded-md border bg-muted/50 px-2 py-1 font-mono text-xs text-foreground">
                          {device.devId}
                        </code>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className={cn(
                            'copy-btn min-w-[72px]',
                            isDevCopied &&
                              'copy-btn--copied border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600 hover:text-white dark:border-emerald-600 dark:bg-emerald-600'
                          )}
                          onClick={() => void copyValue(devCopyKey, device.devId)}
                          title="Copy Device ID"
                          aria-label={`Copy Device ID for ${device.name}`}
                        >
                          {isDevCopied ? 'Copied' : 'Copy'}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <code className="rounded-md border bg-muted/50 px-2 py-1 font-mono text-xs text-foreground">
                          {device.localKey}
                        </code>
                        <Button
                          type="button"
                          variant="outline"
                          size="xs"
                          className={cn(
                            'copy-btn min-w-[72px]',
                            isKeyCopied &&
                              'copy-btn--copied border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-600 hover:text-white dark:border-emerald-600 dark:bg-emerald-600'
                          )}
                          onClick={() => void copyValue(keyCopyKey, device.localKey)}
                          title="Copy Local Key"
                          aria-label={`Copy Local Key for ${device.name}`}
                        >
                          {isKeyCopied ? 'Copied' : 'Copy'}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}
    </section>
  );
}
