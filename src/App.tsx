import { useMemo, useState } from 'react';
import { AlertCircle, Download, RotateCcw, Search } from 'lucide-react';
import { DeviceTable } from './components/DeviceTable';
import { FileDropzone } from './components/FileDropzone';
import { Alert, AlertDescription } from './components/ui/alert';
import { Badge } from './components/ui/badge';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { downloadTxtFile } from './utils/exporters';
import { parseTuyaPreferencesXml, type TuyaDevice } from './utils/tuyaParser';

function App() {
  const [devices, setDevices] = useState<TuyaDevice[]>([]);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const handleFileLoaded = (fileName: string, content: string) => {
    try {
      const extracted = parseTuyaPreferencesXml(content);
      setLoadedFileName(fileName);
      setDevices(extracted);
      setSearch('');

      if (extracted.length === 0) {
        setError('The XML file was parsed, but no Tuya devices with a Local Key were found.');
      } else {
        setError(null);
      }
    } catch (err) {
      setLoadedFileName(fileName);
      setDevices([]);
      setSearch('');
      setError(err instanceof Error ? err.message : 'Unknown error while parsing the file.');
    }
  };

  const handleFileError = (fileName: string, message: string) => {
    setLoadedFileName(fileName);
    setDevices([]);
    setSearch('');
    setError(message);
  };

  const handleReset = () => {
    setDevices([]);
    setLoadedFileName(null);
    setError(null);
    setSearch('');
  };

  const filteredDevices = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return devices;

    return devices.filter((device) =>
      [device.name, device.devId, device.localKey].some((field) =>
        field.toLowerCase().includes(query)
      )
    );
  }, [devices, search]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-10">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <img
                src="./favicon.svg"
                alt=""
                className="size-8 rounded-lg"
                width={32}
                height={32}
                aria-hidden="true"
              />
              <h1 className="text-2xl font-semibold tracking-tight">Tuya Key Extractor</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Extract Tuya Device IDs and Local Keys from Smart Life backups
            </p>
          </div>
          <Badge
            variant="outline"
            className="max-w-full gap-2 px-2.5 py-1 font-normal text-muted-foreground"
            title={loadedFileName ?? 'All XML parsing runs locally in your browser'}
          >
            <span
              className={
                loadedFileName
                  ? error
                    ? 'size-2 shrink-0 rounded-full bg-destructive'
                    : 'size-2 shrink-0 rounded-full bg-emerald-500'
                  : 'size-2 shrink-0 rounded-full bg-amber-500'
              }
              aria-hidden="true"
            />
            <span className={loadedFileName ? 'max-w-[220px] truncate font-mono text-xs text-foreground' : 'text-xs'}>
              {loadedFileName ?? 'Waiting for file'}
            </span>
          </Badge>
        </header>

        <FileDropzone
          onFileLoaded={handleFileLoaded}
          onFileError={handleFileError}
          loadedFileName={loadedFileName}
        />

        {error && (
          <Alert variant="destructive" className="mt-4">
            <AlertCircle />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {devices.length > 0 && (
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
                <Button type="button" variant="outline" onClick={handleReset}>
                  <RotateCcw />
                  Reset
                </Button>
              </div>
            </div>

            <DeviceTable devices={filteredDevices} />
          </section>
        )}
      </main>

      <footer className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-2 border-t px-6 py-6 text-xs text-muted-foreground">
        <span>Sebastian Espei</span>
        <span aria-hidden="true">·</span>
        <a
          href="https://github.com/Skillkiller/TuyaKeyExtractor"
          target="_blank"
          rel="noopener noreferrer"
          className="underline-offset-4 hover:text-foreground hover:underline"
        >
          Source Code
        </a>
        <span aria-hidden="true">·</span>
        <span title={__APP_LICENSE__}>GNU AGPL v3</span>
        <span aria-hidden="true">·</span>
        <code id="app-version" className="font-mono">
          {import.meta.env.DEV
            ? `Dev (${__COMMIT_HASH__})`
            : `v${__APP_VERSION__} (${__COMMIT_HASH__})`}
        </code>
      </footer>
    </div>
  );
}

export default App;
