// Post-build step, run after tstl: everything the build produces stays in the
// tstl output folder (dist/ by default) - nothing is copied to the package
// root.
//
//  1. copies every non-TypeScript file under src/ into the output folder,
//     preserving the relative path - tstl only emits .lua, so html/css/js and
//     any other assets under src/ would otherwise never reach it;
//  2. parks lualib_bundle.lua inside Shared/, because it is require()'d by
//     every emitted module and nanos clients only download Client/ and
//     Shared/.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs"
import { dirname, extname, join, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { readJsonc } from "./jsonc.mjs"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const srcDir = join(root, "src")

const tsconfig = join(root, "tsconfig.json")
const config = existsSync(tsconfig) ? readJsonc(tsconfig) : {}
const { outDir = "./dist" } = config.compilerOptions ?? {}
const out = resolve(root, outDir)

const ext = (file) => extname(file).toLowerCase()

function* walk(dir) {
	if (!existsSync(dir)) return
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name)
		if (entry.isDirectory()) yield* walk(path)
		else if (entry.isFile()) yield path
	}
}

function copy(src, dst) {
	mkdirSync(dirname(dst), { recursive: true })
	cpSync(src, dst)
}

// 1. src/ -> output folder
let copied = 0
for (const file of walk(srcDir)) {
	if (ext(file) === ".ts") continue // compiled by tstl, not copied
	copy(file, join(out, relative(srcDir, file)))
	copied++
}

// 2. lualib_bundle.lua -> Shared/
const lualib = join(out, "lualib_bundle.lua")
if (existsSync(lualib)) {
	const sharedDir = join(out, "Shared")
	mkdirSync(sharedDir, { recursive: true })
	cpSync(lualib, join(sharedDir, "lualib_bundle.lua"))
	rmSync(lualib)
}

console.log(`Copied ${copied} file(s) into ${outDir}`)
