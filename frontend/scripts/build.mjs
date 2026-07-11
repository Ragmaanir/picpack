import { build } from "esbuild"
import { resolve } from "node:path"

const root = process.cwd()

await build({
  absWorkingDir: root,
  entryPoints: [resolve(root, "src/main.ts")],
  bundle: true,
  format: "esm",
  target: "es2022",
  tsconfig: resolve(root, "tsconfig.json"),
  outfile: resolve(root, "dist/main.js"),
})
