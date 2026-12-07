import { ChevronDown, HelpCircle } from 'lucide-react';

export function HowToUse() {
  return (
    <details open className="group mb-4 rounded-xl border bg-card text-card-foreground shadow-xs">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium select-none transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background group-open:rounded-b-none [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <HelpCircle className="size-4 text-muted-foreground" aria-hidden="true" />
          <span>How to use</span>
        </span>
        <ChevronDown
          className="size-4 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="space-y-3 border-t px-4 py-4 text-xs leading-relaxed text-muted-foreground">
        <p>
          Extract <strong className="font-medium text-foreground">Tuya Device IDs</strong> and{' '}
          <strong className="font-medium text-foreground">Local Keys</strong> from Smart Life
          Android backups (<code className="font-mono text-foreground">preferences.xml</code>) for
          Home Assistant, LocalTuya, or tinytuya.
        </p>

        <ol className="list-decimal space-y-1.5 pl-4">
          <li>
            Get the <code className="font-mono text-foreground">preferences*.xml</code> file from an
            older version of the Smart Life app (<code className="font-mono text-foreground">3.6.1</code>).
          </li>
          <li>Drop the XML file onto the upload area above or click to browse.</li>
          <li>
            Filter devices by name, Device ID, or Local Key, copy single values, or export the
            list as <code className="font-mono text-foreground">tuya-keys.txt</code>.
          </li>
        </ol>

        <p className="border-t pt-3 text-muted-foreground">
          Browser-based alternative to{' '}
          <a
            href="https://github.com/MarkWattTech/TuyaKeyExtractor"
            target="_blank"
            rel="noopener noreferrer"
            className="text-foreground underline-offset-4 hover:underline"
          >
            MarkWattTech/TuyaKeyExtractor
          </a>
          : runs locally in your browser with no installation or dependencies.
        </p>
      </div>
    </details>
  );
}
