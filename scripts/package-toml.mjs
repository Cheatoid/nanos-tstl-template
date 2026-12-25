// Writes Package.toml into the tstl output folder (dist/ by default) as part
// of `npm run build`. It runs before tstl: plugins/rewrite-requires.ts locates
// the package root by walking up to the nearest Package.toml, so the output
// folder must already contain one for the Client/Server/Shared side folders to
// be detected while emitting.
//
// package.json's package_type picks the section ([script] or [game_mode]), and
// the arrays/tables in it are read from package.json too, so rebuilding never
// wipes values you set there.
//
// A hand-written Package.toml at the rootDir root takes priority: it is copied
// into the output folder verbatim and package.json is not read at all.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { readJsonc } from "./jsonc.mjs"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")

const tsconfig = join(root, "tsconfig.json")
const config = existsSync(tsconfig) ? readJsonc(tsconfig) : {}
const { outDir = "./dist", rootDir = "./src" } = config.compilerOptions ?? {}
const out = resolve(root, outDir)

const customToml = resolve(root, rootDir, "Package.toml")
if (existsSync(customToml)) {
	mkdirSync(out, { recursive: true })
	copyFileSync(customToml, join(out, "Package.toml"))
	console.log(`Copied ${join(rootDir, "Package.toml")} into ${join(outDir, "Package.toml")} (custom file, package.json ignored)`)
	process.exit(0)
}

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))
const title = pkg.title ?? pkg.name
const author = pkg.author ?? ""
const version = pkg.version ?? "0.0.1"

const type = pkg.package_type ?? "script"
if (type !== "script" && type !== "game-mode") {
	throw new Error(`Unknown package_type "${type}" in package.json - expected "script" or "game-mode"`)
}
const gameMode = type === "game-mode"

// Values start at column 28, matching the layout nanos-world's own files use.
const meta = (key, value) => `${`    ${key} =`.padEnd(28)}${JSON.stringify(value)}`

const tomlValue = (value) => {
	if (typeof value === "string") return JSON.stringify(value)
	if (typeof value === "boolean" || typeof value === "number") return String(value)
	if (Array.isArray(value)) return `[${value.map(tomlValue).join(", ")}]`
	if (value && typeof value === "object") {
		return `{ ${Object.entries(value)
			.map(([k, v]) => `${k} = ${tomlValue(v)}`)
			.join(", ")} }`
	}
	return JSON.stringify(String(value))
}

// Multi-line array, left blank inside when empty, like nanos-world's own files.
const tomlArray = (key, values) => {
	const pad = "    "
	const rows = values.map((value) => `${pad}    ${JSON.stringify(value)},\n`).join("")
	return `${pad}${key} = [\n${values.length ? rows : "\n"}${pad}]`
}

const requirements = `    # packages requirements
${tomlArray("packages_requirements", pkg.packages_requirements ?? [])}
    # asset packs requirements
${tomlArray("assets_requirements", pkg.assets_requirements ?? [])}`

const tail = gameMode
	? `    # compatible maps - maps to be highlighted when starting a new game through main menu
${tomlArray("compatible_maps", pkg.compatible_maps ?? [])}`
	: `    # compatible game modes
${tomlArray("compatible_game_modes", pkg.compatible_game_modes ?? [])}`

const settings = Object.entries(pkg.custom_settings ?? {})
const customSettings = gameMode
	? `

# game-mode custom settings configurations
# those settings can be configured through new game menu, Config.toml and server command line
# and can be accessed through Server.GetCustomSettings() method from any package
[custom_settings]
${settings.length ? settings.map(([key, value]) => `    ${key} = ${tomlValue(value)}`).join("\n") : `    # my_toggle_example = { label = "awesome toggle", type = "boolean", description = "press this!", default = true }`}`
	: ""

const toml = `# vault configurations
[meta]
    # friendly name
${meta("title", title)}
    # contributors
${meta("author", author)}
    # version
${meta("version", version)}

# ${type} configurations
[${gameMode ? "game_mode" : "script"}]
    # whether to force the custom map package to do not load
    force_no_map_package =  false
    # auto destroy all entities spawned by this package when it unloads
    auto_cleanup =          true
    # whether to load all level entities on client - only enable it if your package needs to use level static meshes entities
    load_level_entities =   false
    # the game version (major.minor) at the time this package was created, for granting compatibility between breaking changes
    compatibility_version = "1.176"
${requirements}
${tail}${customSettings}
`

mkdirSync(out, { recursive: true })
writeFileSync(join(out, "Package.toml"), toml)
console.log(`Wrote ${join(outDir, "Package.toml")} (${type})`)
