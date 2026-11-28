import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ZipArchive } from 'archiver';

function getGitInfo() {
  try {
    const epoch = Number(
      execSync('git log -1 --format=%ct', { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim()
    );
    const commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    return {
      epoch: Number.isFinite(epoch) && epoch > 0 ? epoch : 1700000000,
      commit: commit || 'unknown',
    };
  } catch {
    return { epoch: 1700000000, commit: 'unknown' };
  }
}

function collectFiles(dir, baseDir = dir) {
  if (!fs.existsSync(dir)) {
    throw new Error(`Build directory not found: ${dir}. Run "npm run build" first.`);
  }
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const relPath = path.relative(baseDir, fullPath).split(path.sep).join('/');
      files.push({ fullPath, relPath });
    }
  }
  return files.sort((a, b) => (a.relPath < b.relPath ? -1 : a.relPath > b.relPath ? 1 : 0));
}

export async function createDeterministicZip(sourceDir, outFile, version) {
  const files = collectFiles(sourceDir);
  if (files.length === 0) {
    throw new Error(`Build directory is empty: ${sourceDir}`);
  }

  const { epoch, commit } = getGitInfo();
  const envEpoch = process.env.SOURCE_DATE_EPOCH ? Number(process.env.SOURCE_DATE_EPOCH) : null;
  if (envEpoch !== null && (!Number.isFinite(envEpoch) || envEpoch <= 0)) {
    throw new Error(`Invalid SOURCE_DATE_EPOCH: ${process.env.SOURCE_DATE_EPOCH}`);
  }
  const epochSeconds = envEpoch ?? epoch;
  const fixedDate = new Date(epochSeconds * 1000);
  const zipFileName = path.basename(outFile);

  const comment = [
    `Tuya Key Extractor v${version}`,
    `Source: https://github.com/Skillkiller/TuyaKeyExtractor`,
    `Commit: ${commit} (${fixedDate.toISOString()})`,
    `Build Env: Node ${process.version}`,
    `Verify: gh attestation verify ${zipFileName} -R Skillkiller/TuyaKeyExtractor`,
  ].join('\n');

  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(outFile);
    const archive = new ZipArchive({
      zlib: { level: 9 },
      comment,
    });

    output.on('close', resolve);
    output.on('error', reject);
    archive.on('error', reject);

    archive.pipe(output);

    // Append file buffers synchronously in sorted order to avoid async statConcurrency races
    for (const file of files) {
      archive.append(fs.readFileSync(file.fullPath), {
        name: file.relPath,
        date: fixedDate,
        mode: 0o644,
      });
    }

    void archive.finalize();
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));
  const outName = process.argv[2] || `tuya-key-extractor-v${pkg.version}.zip`;
  await createDeterministicZip(path.resolve('dist'), path.resolve(outName), pkg.version);
  console.log(`Created deterministic bundle: ${outName}`);
}
