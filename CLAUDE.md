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
npx vitest --no-watch src/googlePhotos/helpers.test.ts
```

## Testing notes

- Tests use Vitest with `globals: true`, which exposes compatible globals (`vi.fn()`, `vi.mock()`, `describe`, `test`, `expect`). Tests are written in Jest/Vitest style.
- Google Takeout `formatted` timestamp strings use **non-breaking spaces** between time and AM/PM — the format string `"MMM d, yyyy, tt ZZZ"` in `types.ts` accounts for this.
