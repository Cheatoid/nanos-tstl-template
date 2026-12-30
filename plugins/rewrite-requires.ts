import * as fs from "node:fs"
import * as path from "node:path"
import * as tstl from "typescript-to-lua"

// Nanos World's require searcher resolves paths relative to the requiring
// file first, then the package side folders, Shared/, the package root, and
// Packages/. TSTL emits CommonJS-style module names (require("Server.api")),
// so rewrite them per emitting file: same-side modules drop their side
// prefix (require("api.lua")), cross-side modules keep the package-root
// relative path (require("Shared/config.lua")). The searcher does not add
// the ".lua" extension, so it is appended here - but only when the resolved
// path actually exists, checked in the same order the searcher uses.
const SIDES = new Set(["Client", "Server", "Shared"])

/*
// Unused: previously prepended to every emitted file so the shim was
// installed before that file's own require() calls ran. Replaced by
// resolving ".lua" paths directly in rewriteRequires below.
const SEARCHER_SHIM = `do
	local searchers = package.searchers or package.loaders
	if searchers and not searchers.__luaExtWrapped then
		for i = 1, #searchers do
			local original = searchers[i]
			searchers[i] = function(name)
				if type(name) == "string" and not string.match(name, "%.lua$") then
					name = name .. ".lua"
				end
				return original(name)
			end
		end
		searchers.__luaExtWrapped = true
	end
end
`
*/

const toSlash = (p: string) => p.replace(/\\/g, "/")

interface EmitFile {
	side: string | undefined
	pkgRoot: string
	fileDir: string
	bases: string[]
}

// The package root is the nearest ancestor containing Package.toml.
function findPkgRoot(start: string): string {
	let dir = start
	while (true) {
		if (fs.existsSync(path.join(dir, "Package.toml"))) return dir
		const parent = path.dirname(dir)
		if (parent === dir) return start
		dir = parent
	}
}

// The Packages/ searcher base is the Packages folder holding all packages
// (e.g. Server/Packages). Find it by walking up to a dir containing it.
function findPackagesDir(start: string): string | undefined {
	let dir = start
	while (true) {
		const candidate = path.join(dir, "Packages")
		if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) return candidate
		const parent = path.dirname(dir)
		if (parent === dir) return undefined
		dir = parent
	}
}

// Searcher order: current-file dir, current side folder, Shared/,
// package root, Packages/.
function emitInfo(outputPath: string): EmitFile {
	const filePath = path.resolve(outputPath)
	const fileDir = path.dirname(filePath)
	const pkgRoot = findPkgRoot(fileDir)
	const rel = toSlash(path.relative(pkgRoot, filePath))
	const first = rel.split("/")[0]
	const side = SIDES.has(first) ? first : undefined
	const packagesDir = findPackagesDir(pkgRoot)
	const bases = [
		fileDir,
		...(side !== undefined ? [path.join(pkgRoot, side)] : []),
		path.join(pkgRoot, "Shared"),
		pkgRoot,
		...(packagesDir !== undefined ? [packagesDir] : []),
	]
	return { side, pkgRoot, fileDir, bases: [...new Set(bases)] }
}

// Whether `rel` (slash-separated, ".lua"-suffixed) resolves to a file the
// searcher could load, trying each base in order. Paths landing inside the
// package may match files emitted in this same run; anything else (e.g.
// other packages under Packages/) is checked on disk.
function resolvesTarget(file: EmitFile, rel: string, emitted: Set<string>): boolean {
	for (const base of file.bases) {
		const abs = path.join(base, ...rel.split("/"))
		const key = toSlash(path.relative(file.pkgRoot, abs))
		const insidePkg = key !== ".." && !key.startsWith("../") && !path.isAbsolute(key)
		if (insidePkg ? emitted.has(key) || fs.existsSync(abs) : fs.existsSync(abs)) return true
	}
	return false
}

function rewriteRequires(code: string, file: EmitFile, emitted: Set<string>): string {
	return code.replace(/\brequire\("([A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*)"\)/g, (match, name: string) => {
		const parts = name.split(".")
		const modulePath = parts[0] === file.side ? parts.slice(1).join("/") : parts.join("/")
		const rel = `${modulePath}.lua`
		return resolvesTarget(file, rel, emitted) ? `require("${rel}")` : match
	})
}

const plugin: tstl.Plugin = {
	// beforeEmit runs after dependency resolution/bundling, so rewriting
	// require() paths here can't break TSTL's own module resolution.
	beforeEmit(_program, _options, _emitHost, result) {
		const infos = result.map((file) => emitInfo(file.outputPath))
		const emitted = new Set(
			infos.map((info, i) => toSlash(path.relative(info.pkgRoot, path.resolve(result[i].outputPath))))
		)
		result.forEach((file, i) => {
			file.code = rewriteRequires(file.code, infos[i], emitted)
		})
	},
}

export default plugin
