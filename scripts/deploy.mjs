// Deploys non-lua assets into the Nanos World package folders and syncs the
// tstl output (tsconfig outDir) into the package root.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const { outDir = "./" } = JSON.parse(
	readFileSync(join(root, "tsconfig.json"), "utf8"),
).compilerOptions ?? {}
const luaOut = resolve(root, outDir)

// When tstl emits into a staging dir (e.g. ./dist), sync the side folders to
// the package root. With outDir "./" the output is already in place.
if (luaOut !== root) {
	for (const side of ["Client", "Server", "Shared"]) {
		const src = join(luaOut, side)
		if (existsSync(src)) {
			cpSync(src, join(root, side), { recursive: true })
		}
	}
}

// WebUI assets aren't emitted by tstl - copy them alongside the lua output.
const uiSrc = join(root, "src", "Client", "ui")
if (existsSync(uiSrc)) {
	cpSync(uiSrc, join(root, "Client", "ui"), { recursive: true })
}

// lualib_bundle is require()'d by every emitted module.
// Clients only download Client/ and Shared/
const lualib = join(luaOut, "lualib_bundle.lua")
if (existsSync(lualib)) {
	for (const side of [/*"Client", "Server",*/ "Shared"]) {
		const dstDir = join(root, side)
		mkdirSync(dstDir, { recursive: true })
		cpSync(lualib, join(dstDir, "lualib_bundle.lua"))
	}
	rmSync(lualib)
}
