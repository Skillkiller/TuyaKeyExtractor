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
        setError('The XML file was parsed, but no Tuya devices with a Local Key were found.');
      } else {
        setError(null);
      }
    } catch (err) {
      setLoadedFileName(fileName);
      setDevices([]);
      setError(err instanceof Error ? err.message : 'Unknown error while parsing the file.');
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
      [device.name, device.devId, device.localKey].some((field) =>
        field.toLowerCase().includes(query)
      )
    );
  }, [devices, search]);

  return (
    <main className="container">
      <header className="header">
        <h1>Tuya Key Extractor</h1>
        <p className="subtitle">
          Extract your Tuya Device IDs and Local Keys locally in your browser.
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
              placeholder="Search devices (Name, ID, Key)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="toolbar__actions">
              <span className="device-count">
                {filteredDevices.length} / {devices.length} devices
              </span>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => downloadTxtFile(filteredDevices)}
              >
                Export .txt
              </button>
              <button type="button" className="btn btn--secondary" onClick={handleReset}>
                Reset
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
