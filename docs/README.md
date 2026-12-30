# nanos-tstl-template

[![nanos-tstl-types npm](https://img.shields.io/npm/v/@cheatoid/nanos-tstl-types?label=nanos-tstl-types)](https://www.npmjs.com/package/@cheatoid/nanos-tstl-types)
[![typescript-to-lua npm](https://img.shields.io/npm/v/typescript-to-lua?label=typescript-to-lua)](https://www.npmjs.com/package/typescript-to-lua)

Copier template for developing [Nanos World](https://nanos-world.com) projects with [TypeScriptToLua](https://github.com/TypeScriptToLua/TypescriptToLua) (TSTL).

## Requirements

- [Node.js 26+ and npm](https://nodejs.org/en/download)
- [Copier](https://copier.readthedocs.io/en/stable/), installed with `uv tool install copier` or `pipx install copier`

## Create a project

```sh
copier copy --trust --defaults --skip-tasks \
  -d package_type=game-mode \
  -d project_name="My Cool Mode" \
  https://github.com/Cheatoid/nanos-tstl-template \
  ./my-cool-mode

cd my-cool-mode
npm install
npm run build
```

`package_type` defaults to `script`. The output directory name sets the npm
package name, lowercased with spaces replaced by hyphens. When the destination
is the current directory, the template derives the name from `project_name`.
`author` defaults to an empty string.

Use `--vcs-ref=v0.6.3` to pin a template version.  
`--skip-tasks` skips the template's `git init` task.

## Package type

The `package_type` field in `package.json` selects the section generated in
`Package.toml`. Set it during scaffolding or change it in `package.json`.

| Value       | TOML section  | Type-specific fields                 |
| ----------- | ------------- | ------------------------------------ |
| `script`    | `[script]`    | `compatible_game_modes`              |
| `game-mode` | `[game_mode]` | `compatible_maps`, `custom_settings` |

For a script, `compatible_game_modes` lists compatible game modes.
For a game mode, `compatible_maps` lists maps to highlight when starting a new
game from the main menu. `custom_settings` generates the `[custom_settings]`
table; the server can read these values with `Server.GetCustomSettings()`.

Both package types support `title`, `author`, and `version` for `[meta]`, plus
`packages_requirements` and `assets_requirements`.  
The generator reads these fields from `package.json` each time unless
`src/Package.toml` exists.

## Build output

Run `npm run build` to generate `Package.toml`, compile TypeScript to Lua, and
copy assets into `dist/`.  
The build writes:

- `dist/Package.toml`
- `dist/Client/`, `dist/Server/`, and `dist/Shared/`
- Non-TypeScript files from `src/`, copied into the matching output paths
- `dist/Shared/lualib_bundle.lua`

The build does not copy files to the project root. `dist/` contains the package
output and can be used as the package directory, including through a symlink or
junction.

If `src/Package.toml` exists, the build copies it to `dist/Package.toml` and
does not generate TOML from `package.json`.

Other commands:

- `npm run watch` regenerates `Package.toml` and compiles TypeScript in watch mode.
- `npm run copy-assets` copies non-TypeScript files from `src/` into `dist/`.
- `npm run clean` removes `dist/`.
- `npm run lint` and `npm run format` run ESLint and Prettier.

## Update a project

From a generated project's directory, run:

```sh
npm run template:update
```

Commit or stash local changes first. Copier can stop for conflicts when local
edits overlap template changes.

## Nanos World API types

The project uses API declarations from
[`@cheatoid/nanos-tstl-types`](https://www.npmjs.com/package/@cheatoid/nanos-tstl-types).  
Run `npm update @cheatoid/nanos-tstl-types` to update them.

## License

MIT License
