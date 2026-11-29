// Deploys non-lua assets into the Nanos World package folders.
// Lua output is emitted in place by tstl (outDir "./" maps src/{Client,Server,Shared}
// onto the package root), so this script only handles files tstl won't emit.
import { cpSync, existsSync, mkdirSync, unlinkSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

// WebUI assets aren't emitted by tstl - copy them alongside the lua output.
const uiSrc = join(root, "src", "Client", "ui")
if (existsSync(uiSrc)) {
	cpSync(uiSrc, join(root, "Client", "ui"), { recursive: true })
}

// lualib_bundle is require()'d by every emitted module. Clients only download
// Client/ and Shared/, so place a copy in each side folder where the package
// require searcher looks first.
const lualib = join(root, "lualib_bundle.lua")
if (existsSync(lualib)) {
	for (const side of [/*"Client", "Server",*/ "Shared"]) {
		const dstDir = join(root, side)
		mkdirSync(dstDir, { recursive: true })
		cpSync(lualib, join(dstDir, "lualib_bundle.lua"))
	}
}

if (existsSync(lualib)) {
	unlinkSync(lualib)
}
