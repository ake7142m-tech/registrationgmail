import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();
const nextStandaloneRoot = path.join(projectRoot, '.next', 'standalone');
const nextStaticDir = path.join(projectRoot, '.next', 'static');
const publicDir = path.join(projectRoot, 'public');
const outputDir = path.join(projectRoot, 'electron-dist', 'standalone');

function findServerRoot(baseDir) {
  const directServer = path.join(baseDir, 'server.js');
  if (fs.existsSync(directServer)) {
    return baseDir;
  }

  const queue = [baseDir];
  while (queue.length > 0) {
    const current = queue.shift();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (entry.name === 'node_modules' || entry.name === '.next') continue;
      const candidate = path.join(current, entry.name);
      if (fs.existsSync(path.join(candidate, 'server.js'))) {
        return candidate;
      }
      queue.push(candidate);
    }
  }

  return null;
}

if (!fs.existsSync(nextStandaloneRoot)) {
  console.error('Error: .next/standalone not found. Run "npm run build" first.');
  process.exit(1);
}

const serverRoot = findServerRoot(nextStandaloneRoot);
if (!serverRoot) {
  console.error('Error: server.js not found inside .next/standalone.');
  process.exit(1);
}

fs.rmSync(outputDir, { recursive: true, force: true });
fs.mkdirSync(outputDir, { recursive: true });

// Copy standalone server output
fs.cpSync(serverRoot, outputDir, { recursive: true, dereference: true });

// If server.js was nested under a subdirectory, ensure root standalone node_modules is also copied
const rootNodeModules = path.join(nextStandaloneRoot, 'node_modules');
const outNodeModules = path.join(outputDir, 'node_modules');
if (serverRoot !== nextStandaloneRoot && fs.existsSync(rootNodeModules) && !fs.existsSync(outNodeModules)) {
  fs.cpSync(rootNodeModules, outNodeModules, { recursive: true, dereference: true });
}

// Copy Next.js static assets into standalone/.next/static
if (fs.existsSync(nextStaticDir)) {
  const targetStatic = path.join(outputDir, '.next', 'static');
  fs.mkdirSync(path.dirname(targetStatic), { recursive: true });
  fs.cpSync(nextStaticDir, targetStatic, { recursive: true, dereference: true });
}

// Copy public assets into standalone/public
if (fs.existsSync(publicDir)) {
  fs.cpSync(publicDir, path.join(outputDir, 'public'), { recursive: true, dereference: true });
}

console.log(`Prepared Electron standalone bundle at: ${outputDir}`);
