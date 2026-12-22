# code-tools

C# and Java code templates and a class generator: https://marcusmedina.github.io/code-tools/

- `library/<category>/<id>/` – real source files plus `meta.json` (problem, when not to use it, renameable names)
- `objects/` – class generator with ready-made objects (properties, constructor, comparison, builder, MongoDB id)
- `patterns/`, `structures/`, `algorithms/`, `connectors/`, `apis/`, `architecture/` – one page per category, sharing `shared/library.js`
- `shared/builders.js` – factory, strategy, chain of responsibility, state, command, pipeline, linked list, stack, queue, chat connectors, Wolfram|Alpha, free public APIs and five architectures
- `tests/` – behaviour tests for every template, without test frameworks

## Add a template
1. Add `meta.json`, `csharp/` and `java/` under `library/<category>/<id>/`.
2. Add `tests/csharp/<id>.cs` and `tests/java/<id>/Test.java`.
3. Run `node scripts/build-index.mjs`, `npm test` and `npm run verify`.

The site has no build step. Serve the folder with `python3 -m http.server`.

☕ [Buy me a coffee](https://ko-fi.com/marcusmedina)

MIT License.

Every page can download its files as a zip, sorted into folders (`Models/`, `Builders/`, `Interfaces/` and so on) with matching namespaces or packages.
