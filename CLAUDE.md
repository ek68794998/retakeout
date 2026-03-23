# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm test                  # Run all tests once
npm run test:watch        # Run tests in watch mode
npm run test:coverage     # Run tests with coverage report
npx biome check .         # Lint
npx biome check --write . # Lint and auto-fix
```

To run a single test file:
```bash
npm test -- src/googlePhotos/helpers.test.ts
```

## Testing notes

- Tests use Vitest (`vi.fn()`, `vi.mock()`, `describe()`, `test()`, `expect()`) with required `import { ... } from "vitest"`. Tests are written in Jest/Vitest style.
- Tests should leverage `test.each` wherever possible to ensure that test logic is not repeated. When using `test.each`, a type parameter should be provided (e.g., `test.each<[string, string]>([ ['a', 'b' ], ...])`).
- Google Takeout `formatted` timestamp strings use **non-breaking spaces** between time and AM/PM — the format string `"MMM d, yyyy, tt ZZZ"` in `types.ts` accounts for this.
