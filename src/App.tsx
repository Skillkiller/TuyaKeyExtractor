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
    <div className="page">
      <main className="container">
        <header className="header">
          <div className="header__title">
            <img
              src="./favicon.svg"
              alt=""
              className="header__icon"
              width={32}
              height={32}
              aria-hidden="true"
            />
            <h1>Tuya Key Extractor</h1>
          </div>
          <p className="subtitle">
            Extract your Tuya Device IDs and Local Keys locally in your browser.
          </p>
        </header>

        <FileDropzone
          onFileLoaded={handleFileLoaded}
          onFileError={handleFileError}
          loadedFileName={loadedFileName}
        />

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
                aria-label="Search devices"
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
                  disabled={filteredDevices.length === 0}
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

      <footer className="footer">
        <span>Sebastian Espei</span>
        <span aria-hidden="true">·</span>
        <a
          href="https://github.com/Skillkiller/TuyaKeyExtractor"
          target="_blank"
          rel="noopener noreferrer"
        >
          Source Code
        </a>
        <span aria-hidden="true">·</span>
        <a
          href="https://github.com/Skillkiller/TuyaKeyExtractor/blob/master/LICENSE"
          target="_blank"
          rel="noopener noreferrer"
        >
          {__APP_LICENSE__}
        </a>
        <span aria-hidden="true">·</span>
        <code id="app-version">
          {import.meta.env.DEV
            ? `Dev (${__COMMIT_HASH__})`
            : `v${__APP_VERSION__} (${__COMMIT_HASH__})`}
        </code>
      </footer>
    </div>
  );
}

export default App;
