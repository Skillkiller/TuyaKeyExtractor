import { useMemo, useState } from 'react';
import { DeviceTable } from './components/DeviceTable';
import { FileDropzone } from './components/FileDropzone';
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
        setError('Die XML-Datei wurde gelesen, enthält aber keine Tuya-Geräte mit Local Key.');
      } else {
        setError(null);
      }
    } catch (err) {
      setLoadedFileName(fileName);
      setDevices([]);
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler beim Parsen der Datei.');
    }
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
      [device.name, device.devId, device.localKey, device.category, device.homeName]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query))
    );
  }, [devices, search]);

  return (
    <main className="container">
      <header className="header">
        <h1>Tuya Key Extractor</h1>
        <p className="subtitle">
          Lokale Extraktion deiner Tuya Device IDs und Local Keys direkt im Browser.
        </p>
      </header>

      <FileDropzone onFileLoaded={handleFileLoaded} loadedFileName={loadedFileName} />

      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}

      {devices.length > 0 && (
        <section className="results">
          <div className="toolbar">
            <input
              type="search"
              className="search-input"
              placeholder="Geräte durchsuchen (Name, ID, Key, Kategorie)…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="toolbar__actions">
              <span className="device-count">
                {filteredDevices.length} / {devices.length} Geräte
              </span>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => downloadTxtFile(filteredDevices)}
              >
                Als .txt exportieren
              </button>
              <button type="button" className="btn btn--secondary" onClick={handleReset}>
                Zurücksetzen
              </button>
            </div>
          </div>

          <DeviceTable devices={filteredDevices} />
        </section>
      )}
    </main>
  );
}

export default App;
