import { readFileSync } from "node:fs"

// tsconfig.json is JSONC - strip comments before JSON.parse, keeping string
// contents intact.
export function stripJsoncComments(text) {
	let out = ""
	let inString = false
	for (let i = 0; i < text.length; i++) {
		const c = text[i]
		if (inString) {
			out += c
			if (c === "\\") out += text[++i] ?? ""
			else if (c === '"') inString = false
			continue
		}
		if (c === '"') {
			inString = true
			out += c
		} else if (c === "/" && text[i + 1] === "/") {
			while (i < text.length && text[i] !== "\n") i++
			out += "\n"
		} else if (c === "/" && text[i + 1] === "*") {
			i += 2
			while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++
			i++
		} else {
			out += c
		}
	}
	return out
}

export function readJsonc(file) {
	return JSON.parse(stripJsoncComments(readFileSync(file, "utf8")))
}
