# Repository Guidelines

## Project Structure & Module Organization
- Documentation lives in `docs/`, with `requirements.md` capturing product needs, `schedule.md` outlining the MVP timeline, and `README.md` indexing internal notes.
- The VS Code extension source should be created under `extension/` (e.g., the default Yeoman scaffold). Keep `src/` for TypeScript sources, `media/` for webview assets, and `test/` for automated cases.
- Configuration and packaging assets (`package.json`, `tsconfig.json`, `.vscodeignore`) belong at the root of `extension/` to align with `vsce` expectations.

## Build, Test, and Development Commands
- From `extension/`, run `npm install` to sync dependencies after pulling changes.
- Use `npm run compile` to build the TypeScript sources; wire this to `tsc -p ./` in `package.json`.
- Launch a VS Code Extension Host via `npm run watch` (e.g., `tsc -w` plus `code --extensionDevelopmentPath=...`) for iterative development once scripts are defined.
- Execute `npm test` to run the extension tests with `@vscode/test-electron` after the harness is configured.

## Coding Style & Naming Conventions
- TypeScript files use 2-space indentation, ES2020 module syntax, and explicit return types for exported functions.
- Name commands with the `memoPad.` prefix (e.g., `memoPad.addNote`) to avoid collisions.
- When adding webview UI, colocate styles in `media/` and keep React-free HTML unless justified.
- Run `npm run lint` (eslint + prettier) once configured; do not commit formatted output errors.

## Testing Guidelines
- Prefer lightweight integration tests with `@vscode/test-electron`, placing specs in `test/suite/`.
- Name test files `*.test.ts` and mirror the `src/` folder structure.
- Aim for critical-path coverage (add/update/delete memo flows) before cutting a release candidate.

## Commit & Pull Request Guidelines
- Write commits in imperative mood (`Add sidebar webview scaffolding`). Group unrelated changes into separate commits.
- Reference work items in the first line when applicable (`Add memo persistence #12`).
- Pull requests should summarize functional changes, list manual/automated test results, and include screenshots or GIFs when UI changes affect the sidebar view.
