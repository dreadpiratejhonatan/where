import {
  writeFileSync,
  mkdirSync,
  existsSync,
  rmSync,
  renameSync,
  readdirSync,
  readFileSync,
  statSync,
  createWriteStream,
} from "node:fs";
import { join, extname, relative } from "node:path";
import { execSync } from "node:child_process";
import { finished } from "node:stream/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { ZipArchive } = require("archiver");

const root = process.cwd();
const outDir = join(root, "out");
const distDir = join(root, "dist-hostgator");
const zipPath = join(root, "where-hostgator.zip");

/** Pasta de bundles — _next / next / assets dão 403 no HostGator deste domínio */
const ASSET_DIR = "wmap";

const TEXT_EXTS = new Set([
  ".html",
  ".js",
  ".css",
  ".json",
  ".txt",
  ".map",
  ".svg",
  ".xml",
  ".webmanifest",
]);

if (!existsSync(outDir)) {
  console.error('Pasta "out" não encontrada. Rode "npm run build" antes.');
  process.exit(1);
}

function walk(dir, onFile) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, onFile);
    else onFile(full);
  }
}

function relocateAssets(dir) {
  const candidates = ["_next", "next", "assets"];
  let source = null;
  for (const name of candidates) {
    const p = join(dir, name);
    if (existsSync(p) && statSync(p).isDirectory()) {
      source = p;
      break;
    }
  }

  const target = join(dir, ASSET_DIR);
  if (source) {
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
    renameSync(source, target);
    console.log(`Renomeado: ${source.split(/[/\\]/).pop()} → ${ASSET_DIR}`);
  } else if (!existsSync(target)) {
    console.error("Pasta de assets do Next não encontrada em", dir);
    process.exit(1);
  }

  let rewritten = 0;
  walk(dir, (filePath) => {
    const ext = extname(filePath).toLowerCase();
    if (!TEXT_EXTS.has(ext)) return;

    const before = readFileSync(filePath, "utf8");
    let after = before;
    for (const bad of ["_next", "next", "assets"]) {
      after = after
        .replaceAll(`/${bad}/`, `/${ASSET_DIR}/`)
        .replaceAll(`/where/${bad}/`, `/where/${ASSET_DIR}/`)
        .replaceAll(`"/${bad}/`, `"/${ASSET_DIR}/`)
        .replaceAll(`'/${bad}/`, `'/${ASSET_DIR}/`)
        .replaceAll(`"${bad}/`, `"${ASSET_DIR}/`)
        .replaceAll(`'${bad}/`, `'${ASSET_DIR}/`)
        .replaceAll(`\\/${bad}\\/`, `\\/${ASSET_DIR}\\/`)
        .replaceAll(`\\/where\\/${bad}\\/`, `\\/where\\/${ASSET_DIR}\\/`);
    }
    after = after.replaceAll(
      `/where/${ASSET_DIR}/${ASSET_DIR}/`,
      `/where/${ASSET_DIR}/`,
    );

    if (after !== before) {
      writeFileSync(filePath, after, "utf8");
      rewritten += 1;
    }
  });

  console.log(`Referências reescritas em ${rewritten} arquivo(s)`);
}

async function createFlatZip(sourceDir, destinationZip) {
  if (existsSync(destinationZip)) rmSync(destinationZip, { force: true });

  const output = createWriteStream(destinationZip);
  const archive = new ZipArchive({ zlib: { level: 9 } });

  archive.on("warning", (err) => {
    if (err.code !== "ENOENT") throw err;
    console.warn(err);
  });
  archive.on("error", (err) => {
    throw err;
  });

  archive.pipe(output);

  // false = conteúdo na RAIZ do zip (sem pasta wrapper, sem "./")
  archive.directory(sourceDir, false);

  await archive.finalize();
  await finished(output);

  const entries = [];
  walk(sourceDir, (filePath) => {
    entries.push(relative(sourceDir, filePath).replaceAll("\\", "/"));
  });
  console.log(`ZIP com ${entries.length} arquivo(s)`);
}

const htaccess = `# HostGator — jhonatanribeiro.com/where
# Bundles em /where/wmap/  (_next, next e assets dão 403 neste host)
DirectoryIndex index.html

<IfModule mod_authz_core.c>
  Require all granted
</IfModule>

<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /where/

  RewriteRule ^wmap/ - [L]

  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]

  RewriteRule ^ index.html [L]
</IfModule>

<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType text/css "access plus 1 year"
  ExpiresByType application/javascript "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/svg+xml "access plus 1 year"
  ExpiresByType image/webp "access plus 1 year"
  ExpiresByType font/woff2 "access plus 1 year"
</IfModule>
`;

const readme = `WHERE — Upload HostGator
========================

Destino: https://jhonatanribeiro.com/where

Este ZIP tem os arquivos NA RAIZ (index.html, wmap/, .htaccess...).
Nao ha pasta "where" dentro do zip.

PASTA DOS JS/CSS: wmap/
(_next, next e assets dao 403 neste HostGator)

1. Abra public_html/where/ e APAGUE TUDO
2. Extraia o conteudo deste ZIP DENTRO de public_html/where/
   (deve ficar: public_html/where/index.html — nao where/where/)
3. Ative "Show Hidden Files" e confira .htaccess + wmap/
4. Teste: https://jhonatanribeiro.com/where/wmap/ok.txt
5. Abra https://jhonatanribeiro.com/where/ com Ctrl+F5
`;

relocateAssets(outDir);
writeFileSync(join(outDir, ASSET_DIR, "ok.txt"), "wmap-ok\n", "utf8");
writeFileSync(join(outDir, ".htaccess"), htaccess, "utf8");
writeFileSync(join(outDir, "LEIA-ME-UPLOAD.txt"), readme, "utf8");

if (existsSync(distDir)) rmSync(distDir, { recursive: true, force: true });
mkdirSync(distDir, { recursive: true });

execSync(`xcopy "${outDir}" "${distDir}\\" /E /I /Y /Q /H`, {
  stdio: "inherit",
  shell: "cmd.exe",
});

if (!existsSync(join(distDir, ".htaccess"))) {
  writeFileSync(join(distDir, ".htaccess"), htaccess, "utf8");
}

await createFlatZip(distDir, zipPath);

console.log("\nZIP pronto:", zipPath);
console.log(`Raiz do zip: index.html + ${ASSET_DIR}/ + .htaccess`);
console.log("Extraia DENTRO de public_html/where/");
