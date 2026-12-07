import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, FileCode2, Upload } from 'lucide-react';
import { cn } from '../lib/utils';

type DragState = 'idle' | 'valid' | 'invalid';

const XML_MIME_TYPES = new Set(['text/xml', 'application/xml']);

function getDragState(dataTransfer: DataTransfer | null): DragState {
  if (!dataTransfer || !dataTransfer.types.includes('Files')) {
    return 'idle';
  }

  const fileItems = Array.from(dataTransfer.items ?? []).filter((item) => item.kind === 'file');
  if (fileItems.length === 0) {
    return 'valid';
  }

  const firstType = fileItems[0].type.trim().toLowerCase();
  if (!firstType) {
    // Browser/OS did not expose MIME metadata during drag; allow drop
    return 'valid';
  }

  return XML_MIME_TYPES.has(firstType) ? 'valid' : 'invalid';
}

interface FileDropzoneProps {
  onFileLoaded: (fileName: string, content: string) => void;
  onFileError: (fileName: string, message: string) => void;
  loadedFileName: string | null;
}

export function FileDropzone({ onFileLoaded, onFileError, loadedFileName }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragState, setDragState] = useState<DragState>('idle');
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
      const nextState = getDragState(event.dataTransfer);
      if (nextState === 'idle') return;
      event.preventDefault();
      setDragState(nextState);
    };

    const onWindowDragLeave = (event: globalThis.DragEvent) => {
      if (event.relatedTarget === null) {
        setDragState('idle');
      }
    };

    const onWindowDrop = (event: globalThis.DragEvent) => {
      if (!event.dataTransfer?.files.length) return;
      event.preventDefault();
      setDragState('idle');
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
    setDragState('idle');
    void handleFile(event.dataTransfer.files[0]);
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    void handleFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const isInvalidDrag = dragState === 'invalid';

  return (
    <div
      className={cn(
        'dropzone group flex cursor-pointer rounded-xl border border-dashed bg-card shadow-xs transition-colors',
        'hover:border-foreground/30 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        isCompact
          ? 'flex-row items-center justify-between gap-4 px-4 py-3 text-left'
          : 'min-h-[320px] flex-1 flex-col items-center justify-center px-6 py-12 text-center',
        dragState === 'valid' && 'border-foreground/50 bg-muted/60',
        isInvalidDrag && 'border-destructive bg-destructive/5 hover:border-destructive hover:bg-destructive/5'
      )}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const nextState = getDragState(e.dataTransfer);
        if (nextState !== 'idle') {
          setDragState(nextState);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setDragState('idle');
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
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-md border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground',
                isInvalidDrag &&
                  'border-destructive/30 bg-destructive/10 text-destructive group-hover:text-destructive'
              )}
              aria-hidden="true"
            >
              {isInvalidDrag ? <AlertCircle className="size-4" /> : <FileCode2 className="size-4" />}
            </div>
            <p
              className={cn(
                'truncate text-sm font-normal text-foreground',
                isInvalidDrag && 'font-medium text-destructive'
              )}
            >
              {isInvalidDrag ? (
                'Not an XML file'
              ) : (
                <>
                  Loaded file: <span className="font-medium">{loadedFileName}</span>
                </>
              )}
            </p>
          </div>
          <span
            className={cn(
              'shrink-0 text-xs text-muted-foreground transition-colors group-hover:text-foreground',
              isInvalidDrag && 'text-destructive group-hover:text-destructive'
            )}
          >
            {isInvalidDrag ? 'Please drop a .xml file' : 'Drop or click to replace'}
          </span>
        </>
      ) : (
        <>
          <div
            className={cn(
              'mb-3 flex size-11 items-center justify-center rounded-lg border bg-muted/50 text-muted-foreground transition-colors group-hover:text-foreground',
              isInvalidDrag &&
                'border-destructive/30 bg-destructive/10 text-destructive group-hover:text-destructive'
            )}
            aria-hidden="true"
          >
            {isInvalidDrag ? <AlertCircle className="size-5" /> : <Upload className="size-5" />}
          </div>
          <p
            className={cn(
              'text-sm font-normal text-foreground',
              isInvalidDrag && 'font-medium text-destructive'
            )}
          >
            {isInvalidDrag ? (
              'Not an XML file'
            ) : (
              <>
                Drop <span className="font-medium">preferences.xml</span> here or click to browse
              </>
            )}
          </p>
          <p className={cn('mt-1 text-xs text-muted-foreground', isInvalidDrag && 'text-destructive/90')}>
            {isInvalidDrag
              ? 'Please drop a .xml file such as preferences.xml'
              : 'Drop anywhere on this window · Processed locally with zero network requests'}
          </p>
        </>
      )}
    </div>
  );
}
