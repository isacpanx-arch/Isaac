import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexPath = path.resolve(__dirname, "../api-zod/src/index.ts");

// Only export Zod schemas from generated/api — the types folder duplicates names
const fixed = 'export * from "./generated/api";\n';
writeFileSync(indexPath, fixed, "utf-8");
console.log("Fixed api-zod/src/index.ts");
