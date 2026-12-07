import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { FileCode2, Upload } from 'lucide-react';
import { cn } from '../lib/utils';

interface FileDropzoneProps {
  onFileLoaded: (fileName: string, content: string) => void;
  onFileError: (fileName: string, message: string) => void;
  loadedFileName: string | null;
}

export function FileDropzone({ onFileLoaded, onFileError, loadedFileName }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const isCompact = Boolean(loadedFileName);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      onFileLoaded(file.name, text);
    } catch {
      onFileError(file.name, 'Could not read the selected file. Please drop a valid .xml file.');
    }
  };

  const handleFileRef = useRef(handleFile);
  handleFileRef.current = handleFile;

  useEffect(() => {
    const onWindowDragOver = (event: globalThis.DragEvent) => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      setIsDragging(true);
    };

    const onWindowDragLeave = (event: globalThis.DragEvent) => {
      if (event.relatedTarget === null) {
        setIsDragging(false);
      }
    };

    const onWindowDrop = (event: globalThis.DragEvent) => {
      if (!event.dataTransfer?.files.length) return;
      event.preventDefault();
      setIsDragging(false);
      void handleFileRef.current(event.dataTransfer.files[0]);
    };

    window.addEventListener('dragover', onWindowDragOver);
    window.addEventListener('dragleave', onWindowDragLeave);
    window.addEventListener('drop', onWindowDrop);

    return () => {
      window.removeEventListener('dragover', onWindowDragOver);
      window.removeEventListener('dragleave', onWindowDragLeave);
      window.removeEventListener('drop', onWindowDrop);
    };
  }, []);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files[0]);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = '';
  };

  return (
    <div
      ref={dropzoneRef}
      className={cn(
        'dropzone group flex cursor-pointer rounded-xl border border-dashed bg-card shadow-xs transition-colors',
        'hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        isCompact
          ? 'flex-row items-center justify-between gap-4 px-4 py-3 text-left'
          : 'min-h-[320px] flex-1 flex-col items-center justify-center px-6 py-12 text-center',
        isDragging && 'border-foreground/50 bg-muted/60'
      )}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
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

      {isCompact ? (
        <>
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground"
              aria-hidden="true"
            >
              <FileCode2 className="size-4" />
            </div>
            <p className="truncate text-sm font-normal text-foreground">
              Loaded file: <span className="font-medium">{loadedFileName}</span>
            </p>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground transition-colors group-hover:text-foreground">
            Drop or click to replace
          </span>
        </>
      ) : (
        <>
          <div
            className="mb-3 flex size-11 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground"
            aria-hidden="true"
          >
            <Upload className="size-5" />
          </div>
          <p className="text-sm font-normal text-foreground">
            Drop <span className="font-medium">preferences.xml</span> here or click to browse
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Drop anywhere on this window · Processed locally with zero network requests
          </p>
        </>
      )}
    </div>
  );
}
