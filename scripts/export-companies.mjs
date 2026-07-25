/**
 * Gera public/companies.json a partir do mock TypeScript.
 * No HostGator, dá para atualizar só o JSON sem rebuild completo.
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const out = execSync(
  `npx --yes tsx -e "import { mockCompanies } from './data/mockCompanies.ts'; process.stdout.write(JSON.stringify(mockCompanies, null, 2))"`,
  { cwd: root, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 },
);

const publicDir = join(root, "public");
mkdirSync(publicDir, { recursive: true });
const target = join(publicDir, "companies.json");
writeFileSync(target, out.endsWith("\n") ? out : `${out}\n`, "utf8");

const data = JSON.parse(out);
console.log(`Exportado ${data.length} empresas → public/companies.json`);
