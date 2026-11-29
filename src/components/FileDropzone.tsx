import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';

interface FileDropzoneProps {
  onFileLoaded: (fileName: string, content: string) => void;
  onFileError: (fileName: string, message: string) => void;
  loadedFileName: string | null;
}

export function FileDropzone({ onFileLoaded, onFileError, loadedFileName }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      onFileLoaded(file.name, text);
    } catch {
      onFileError(file.name, 'Could not read the selected file. Please drop a valid .xml file.');
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = '';
  };

  return (
    <div
      className={`dropzone ${isDragging ? 'dropzone--active' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDragging(false);
        }
      }}
      onDrop={handleDrop}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xml,text/xml,application/xml"
        onChange={handleChange}
        hidden
      />
      <div className="dropzone__icon" aria-hidden="true">
        📄
      </div>
      <p className="dropzone__title">
        {loadedFileName ? (
          <>
            Loaded file: <strong>{loadedFileName}</strong>
          </>
        ) : (
          <>
            Drop <strong>preferences.xml</strong> here or click to browse
          </>
        )}
      </p>
      <p className="dropzone__hint">
        100% local processing in your browser — no data ever leaves your PC.
      </p>
    </div>
  );
}
