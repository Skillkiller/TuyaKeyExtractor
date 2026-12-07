import { Badge } from './ui/badge';

interface HeaderProps {
  loadedFileName: string | null;
  hasError: boolean;
}

export function Header({ loadedFileName, hasError }: HeaderProps) {
  return (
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
              ? hasError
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
  );
}
