# Version history for image-duplicate-remover

This changelog covers the version history and possible upcoming changes.
It follows the guidance from https://keepachangelog.com/en/1.0.0/.

## Unreleased

- Convert the runtime and CLI to strict TypeScript ESM with declarations,
  declaration maps, and source maps
- Replace `better-sqlite3` and the transitive `tozan` implementation dependency
  with a local `node:sqlite` adapter while preserving the database schema
- Replace OpenSSL-dependent file hashing with `node:crypto`
- Replace `readline-sync` with an asynchronous, injectable prompt API and await
  the complete removal workflow in the CLI
- Stop writing `database-content.json` implicitly; database JSON output now
  requires the explicit `--dump-json` option
- Remove unconditional metric/debug output and use argument-safe
  GraphicsMagick subprocess calls
- Replace Tape with TypeScript `node:test`; 24 tests enforce 100% line and
  function coverage
- Add repeatable Node.js, Bun, and Deno API/CLI probes to the existing CI job,
  reusing its checkout, dependency installation, GraphicsMagick installation,
  and build; the Deno probe uses `--allow-run=gm`
- Ignore generated `dist` in source control and document the explicit
  build-before-pack/publish flow required by `ignore-scripts=true`
- Migrate linting from ESLint to Oxlint with nursery rules enabled
- Remove ESLint, eslint-config-paazmaya, and related dependencies
- Minimum supported Node.js version lifted from `22.11.0` to `24.12.0`

## `v0.5.0` (2024-12-21)

- Minimum supported Node.js version lifted from `18.12.0` to `22.11.0`
- Reducing dependency list by removing `better-sqlite3` from direct dependencies, since it comes via `tozan` anyway

## `v0.4.1` (2023-12-04)

- No more testing at Travis CI, due to very limited usage availability
- Remove `hasha` dependency, since the same functionality is used from `tozan`

## `v0.4.0` (2023-06-28)

- It's all ES Modules now
- Since Travis CI changed their free tier abilities, just one version of Node.js is tested there. More version coverage in testing is gained via GitHub Actions and Appveyor
- Minimum supported Node.js version lifted from `10.13.0` to `18.12.0`

## `v0.3.0` (2020-06-03)

- Minimum Node.js version lifted from `8.11.1` to `10.13.0`
- Run tests also against Node.js version 14. Now versions 10 (Travis), 12 (AppVeyor), and 14 (Travis) of Node.js are covered

## `v0.2.3` (2019-05-29)

- Update dependencies to avoid any security issues
- Update tested [GraphicsMagick](https://sourceforge.net/projects/graphicsmagick/) to version `1.3.31`

## `v0.2.2` (2018-12-19)

- Use [`npm-shrinkwrap.json`](https://docs.npmjs.com/files/shrinkwrap.json) for locking the working set of 3rd party dependencies
- Previous migration from `node-sqlite3` to `better-sqlite3` was not properly tested #25
- Renamed the column `sha256` to `hash` in the database table `files`

## `v0.2.1` (2018-08-13)

- Switched from using `node-sqlite3` to `better-sqlite3` #15

## `v0.2.0` (2018-05-14)

- Enable the use of existing SQLite database
- Use `filesize` to find matches too, when `sha256` was not a match
- Minimum Node.js version lifted from `4.2.0` to `8.11.1`

## `v0.1.0` (2017-02-07)

- Gets the job simply done with SHA-256 :neckbeard: checking, hence first release. Released 6 months late.
