const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const pkgPath = path.join(root, 'package.json');
const versionPath = path.join(root, 'public', 'version.json');
const changelogPath = path.join(root, 'CHANGELOG.md');

const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const arg = process.argv[2] || 'patch';

const parts = pkg.version.split('.').map((n) => parseInt(n, 10) || 0);
while (parts.length < 3) parts.push(0);

let nextVersion;
if (/^\d+\.\d+\.\d+$/.test(arg)) {
  nextVersion = arg;
} else if (arg === 'major') {
  nextVersion = `${parts[0] + 1}.0.0`;
} else if (arg === 'minor') {
  nextVersion = `${parts[0]}.${parts[1] + 1}.0`;
} else {
  nextVersion = `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
}

pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

const versionManifest = {
  version: nextVersion,
  minRequiredVersion: nextVersion,
  updatedAt: new Date().toISOString(),
};
fs.writeFileSync(versionPath, JSON.stringify(versionManifest, null, 2) + '\n', 'utf8');

const dateStr = new Date().toISOString().slice(0, 10);
const entry = `## v${nextVersion} (${dateStr})\n- Release sync generated via scripts/bump.cjs\n\n`;
const existing = fs.existsSync(changelogPath)
  ? fs.readFileSync(changelogPath, 'utf8')
  : '# Changelog — Maxim Thermal Engineering ERP\n\n';
if (!existing.includes(`## v${nextVersion}`)) {
  const headerEnd = existing.indexOf('\n\n') + 2;
  const updated =
    headerEnd > 1
      ? existing.slice(0, headerEnd) + entry + existing.slice(headerEnd)
      : existing + '\n' + entry;
  fs.writeFileSync(changelogPath, updated, 'utf8');
}

console.log(`Bumped version cleanly to v${nextVersion} (package.json, public/version.json, CHANGELOG.md)`);
