// Fetches the generated Nanos World TypeScriptToLua declarations.
// Source: the `types` orphan branch of Cheatoid/nanos-tstl-gen, published by
// that repo's GitHub Actions workflow on every push to main.
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const out = join(root, "types", "index.d.ts")
const url = "https://raw.githubusercontent.com/Cheatoid/nanos-tstl-gen/types/types/index.d.ts"

try {
	const res = await fetch(url)
	if (!res.ok) throw new Error(`HTTP ${res.status}`)
	const text = await res.text()
	mkdirSync(dirname(out), { recursive: true })
	writeFileSync(out, text)
	console.log(`Fetched ${url} -> types/index.d.ts`)
} catch (error) {
	const message = error instanceof Error ? error.message : String(error)
	if (existsSync(out)) {
		console.warn(`Warning: could not fetch types (${message}); keeping existing types/index.d.ts`)
	} else {
		console.error(`Error: could not fetch types and no local copy exists: ${message}`)
		process.exit(1)
	}
}
