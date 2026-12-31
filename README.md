# image-duplicate-remover

> Remove duplicate images from the two given directories recursively

[![Node.js CI](https://github.com/paazmaya/image-duplicate-remover/actions/workflows/linting-and-unit-testing.yml/badge.svg)](https://github.com/paazmaya/image-duplicate-remover/actions/workflows/linting-and-unit-testing.yml)
[![codecov](https://codecov.io/gh/paazmaya/image-duplicate-remover/branch/main/graph/badge.svg)](https://codecov.io/gh/paazmaya/image-duplicate-remover)
[![Code Smells](https://sonarcloud.io/api/project_badges/measure?project=paazmaya_image-duplicate-remover&metric=code_smells)](https://sonarcloud.io/dashboard?id=paazmaya_image-duplicate-remover)

Too many images that are the same but might have different dates and other metadata.
This tool compares images based on the following criteria:

- [x] SHA-256 hash of the file, since `v0.1.0`
- [x] File size in bytes, will be in `v0.2.0`
- [ ] Width and height
- [ ] Bit dept
- [ ] Number of unique colors
- [ ] Image contents comparison

The idea is to start from stronger method, while progressing towards a weaker method.

Please note that the minimum supported version of [Node.js](https://nodejs.org/en/) is `24.12.0`, which is [the active Long Term Support (LTS) version](https://github.com/nodejs/Release#release-schedule).

SQLite via Node's built-in `node:sqlite` is used for storing metadata. Storage is
provided by a local, portable adapter, so there is no separate native SQLite or
unpublished sibling dependency to compile.

It will be possible to reuse the resulting database file and skip reading the files, in the `v0.2.0` release.
Reading the information from image file is the most time consuming part within the execution of this tool.

## Installation

Starting with version `0.3.0`, additional tools are needed.

Make sure to have [GraphicsMagick](https://www.graphicsmagick.org/) (minimum version `1.3.18`) available in the `PATH`.
It can be installed for example in Mac via [Brew](https://brew.sh):

```sh
brew install graphicsmagick
```

In Ubuntu it is usually available via:

```sh
sudo apt-get install graphicsmagick
```

Windows users could [download an installer package](https://www.graphicsmagick.org/INSTALL-windows.html#installing-using-installer-package).

Now install the command line tool globally, which might need increased privileges:

```sh
[sudo] npm install --global image-duplicate-remover
```

Please note that while in Linux and with `sudo`, some of the dependencies might fail to install,
which can be fixed in some case by `sudo npm install --global --unsafe-perm image-duplicate-remover`.
See more details at [docs.npmjs.com](https://docs.npmjs.com/misc/config#unsafe-perm).

## Command line options

The available command line options can be seen via command:

```sh
image-duplicate-remover --help
```

The output will be something similar to:

```sh
image-duplicate-remover [options] <primary directory> <secondary directory>

  -h, --help             Help and usage instructions
  -V, --version          Version number
  -v, --verbose          Verbose output, will print which file is currently being processed
  -D, --database String    SQLite database to use
  -S, --skip-reading       Reuse an existing database without reading files
  -n, --dry-run            Show matches without removing files
  -J, --dump-json String   Write database contents to a JSON file

Version 0.2.2
```

### Example commands

The following command shows how two folders are compared, but nothing will be removed since the `--dry-run` option is used.

```sh
image-duplicate-remover -vn a b
```

Database contents are not written to JSON unless `--dump-json <path>` is given.
For example:

```sh
image-duplicate-remover -n --dump-json database-content.json a b
```

## JavaScript API

The default export and the named confirmation helpers are asynchronous. The
default terminal prompt can be replaced for non-interactive callers and tests:

```js
import duplicateRemover from 'image-duplicate-remover';

const summary = await duplicateRemover(primaryDirectory, secondaryDirectory, {
  database: 'images.sqlite',
  dryRun: false,
  prompt: async (question) => 'no'
});
```

The package ships strict TypeScript declarations and public types together with
the emitted ESM JavaScript and source maps.

## Runtimes

Node.js 24.12+, Bun 1.4.5+, and Deno 2.9.10+ are release-tested. The emitted
package and CLI include repeatable API and CLI probes for all three runtimes.
Because GraphicsMagick runs as an external process, Deno must be started with
`--allow-run=gm` (the probe also uses `--allow-read` and `--allow-write` for
fixtures and SQLite).

## Contributing

First thing to do is to file [an issue](https://github.com/paazmaya/image-duplicate-remover/issues).

["A Beginner's Guide to Open Source: The Best Advice for Making your First Contribution"](https://www.erikaheidi.com/blog/a-beginners-guide-to-open-source-the-best-advice-for-making-your-first-contribution/).

[Also there is a blog post about "45 Github Issues Dos and Don’ts"](https://davidwalsh.name/45-github-issues-dos-donts).

The project is written in strict TypeScript and emits ESM JavaScript,
declarations, declaration maps, and source maps into `dist`.
Linting is done with [Oxlint](https://oxc.rs/docs/guide/usage/linter.html).
The generated `dist` directory is ignored by source control. Build it with
`npm run build` before explicitly packing or publishing; `.npmignore` ensures
the npm `files` allowlist includes the compiled CLI and declarations.

```sh
npm install
npm run typecheck
npm run lint
```

Automated testing is done with [`node:test`](https://nodejs.org/api/test.html).
Run it with `npm test`, or run the complete Node, Bun, and Deno package check
with `npm run check`. Coverage requires 100% line coverage, with additional
function and branch thresholds.

## Releasing

The repository intentionally keeps `ignore-scripts=true`. Before publishing:

1. Update the package version and this changelog.
2. Install GraphicsMagick for the local runtime probes.
3. Run `npm ci --ignore-scripts` and `npm run check`. This performs type
   checking, linting, coverage, package inspection, and Node.js/Bun/Deno API
   and CLI probes.
4. Run `npm run build` explicitly, then create a tarball with
   `npm pack --pack-destination <temporary-directory>`.
5. Inspect the archive for `dist/index.js`, declarations/maps, and executable
   `dist/bin/image-duplicate-remover.js`.
6. Publish the verified artifact with `npm publish --ignore-scripts`.

The Deno probe requires `--allow-read`, `--allow-write`, and `--allow-run=gm`.
`prepack` is a safeguard only when scripts are explicitly enabled; the normal
release path must build first because lifecycle scripts are disabled.

## Version history

[Changes happening across different versions and upcoming changes are tracked in the `CHANGELOG.md` file.](CHANGELOG.md)

## License

Licensed under [the MIT license](LICENSE).

Copyright (c) [Juga Paazmaya](https://paazmaya.fi) <paazmaya@yahoo.com>
