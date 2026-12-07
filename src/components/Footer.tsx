export function Footer() {
  return (
    <footer className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-center gap-2 border-t px-6 py-6 text-xs text-muted-foreground">
      <span>Sebastian Espei</span>
      <span aria-hidden="true">·</span>
      <a
        href="https://github.com/Skillkiller/TuyaKeyExtractor"
        target="_blank"
        rel="noopener noreferrer"
        className="underline-offset-4 hover:text-foreground hover:underline"
      >
        Source Code
      </a>
      <span aria-hidden="true">·</span>
      <span title={__APP_LICENSE__}>GNU AGPL v3</span>
      <span aria-hidden="true">·</span>
      <code id="app-version" className="font-mono">
        {import.meta.env.DEV
          ? `Dev (${__COMMIT_HASH__})`
          : `v${__APP_VERSION__} (${__COMMIT_HASH__})`}
      </code>
    </footer>
  );
}
