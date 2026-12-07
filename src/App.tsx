import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { DeviceTable } from './components/DeviceTable';
import { FileDropzone } from './components/FileDropzone';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HowToUse } from './components/HowToUse';
import { Alert, AlertDescription } from './components/ui/alert';
import { parseTuyaPreferencesXml, type TuyaDevice } from './utils/tuyaParser';

function App() {
  const [devices, setDevices] = useState<TuyaDevice[]>([]);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileError = (fileName: string, message: string) => {
    setLoadedFileName(fileName);
    setDevices([]);
    setError(message);
  };

  const handleFileLoaded = (fileName: string, content: string) => {
    try {
      const extracted = parseTuyaPreferencesXml(content);
      setLoadedFileName(fileName);
      setDevices(extracted);

      if (extracted.length === 0) {
        setError('The XML file was parsed, but no Tuya devices with a Local Key were found.');
      } else {
        setError(null);
      }
    } catch (err) {
      handleFileError(
        fileName,
        err instanceof Error ? err.message : 'Unknown error while parsing the file.'
      );
    }
  };

  const handleReset = () => {
    setDevices([]);
    setLoadedFileName(null);
    setError(null);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-10">
        <Header loadedFileName={loadedFileName} hasError={Boolean(error)} />

        {!loadedFileName && <HowToUse />}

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
          <DeviceTable key={loadedFileName ?? 'devices'} devices={devices} onReset={handleReset} />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
