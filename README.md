# edgeforge

`edgeforge` generates practical edge-case test matrices from simple field definitions.

It is a small static app aimed at one specific problem: turning a handful of inputs like `email:string:required` or `age:number:optional` into a baseline test case plus a focused set of edge cases you can paste into a ticket, PR, or test plan.

## What it does

- Builds a valid baseline payload
- Generates per-field edge cases without exploding into full combinatorics
- Produces a compound stress case
- Exports cases as Markdown and JSON
- Runs entirely in the browser, with no backend and no dependencies

## Quick Start

Open `docs/index.html` in a browser, or publish the `docs/` folder with GitHub Pages.

Field format:

```text
name:type:required
email:string:required
age:number:optional
subscribed:boolean:optional
signupDate:date:required
```

Supported types:

- `string`
- `number`
- `boolean`
- `date`
- `enum(red|green|blue)`

## Development

Run tests:

```bash
npm test
```

## Why this exists

Most edge-case generation tools either stay too abstract or explode into useless combinations. `edgeforge` stays intentionally narrow: one baseline, targeted field mutations, and one stress payload.
