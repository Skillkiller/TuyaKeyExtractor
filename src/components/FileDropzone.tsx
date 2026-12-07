import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileCode2, Upload } from 'lucide-react';
import { cn } from '../lib/utils';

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
      className={cn(
        'dropzone group flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed bg-card px-6 py-10 text-center shadow-xs transition-colors',
        'hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        isDragging && 'border-foreground/50 bg-muted/60'
      )}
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
      <div
        className="mb-3 flex size-10 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground"
        aria-hidden="true"
      >
        {loadedFileName ? <FileCode2 className="size-5" /> : <Upload className="size-5" />}
      </div>
      <p className="text-sm font-normal text-foreground">
        {loadedFileName ? (
          <>
            Loaded file: <span className="font-medium">{loadedFileName}</span>
          </>
        ) : (
          <>
            Drop <span className="font-medium">preferences.xml</span> here or click to browse
          </>
        )}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        Processed in your browser with zero network requests
      </p>
    </div>
  );
}
