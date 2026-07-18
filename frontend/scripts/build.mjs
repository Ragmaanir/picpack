import { build } from "esbuild"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const dist = resolve(root, "dist")
const bundlePath = resolve(dist, "main.js")
const htmlPath = resolve(dist, "index.html")
const stylesPath = resolve(root, "src/styles.css")
const templatePath = resolve(root, "index.html")

await mkdir(dist, { recursive: true })
await build({
  absWorkingDir: root,
  entryPoints: [resolve(root, "src/main.ts")],
  bundle: true,
  format: "esm",
  target: "es2022",
  tsconfig: resolve(root, "tsconfig.json"),
  outfile: bundlePath,
})

const js = (await readFile(bundlePath, "utf8")).replaceAll("</script", "<\\/script")
const css = (await readFile(stylesPath, "utf8")).replaceAll("</style", "<\\/style")
const template = await readFile(templatePath, "utf8")
const html = template
  .replace("{{style}}", css)
  .replace("{{script}}", js)

await writeFile(htmlPath, html)
