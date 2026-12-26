# specimen-drawer-mapper

[日本語](README.ja.md)

Check specimen assignments against explicit drawer slots.

## Install and use

```sh
npm install https://github.com/mush-dot-com/specimen-drawer-mapper/archive/refs/tags/v0.1.0.tar.gz
```

```js
import { mapDrawer } from 'specimen-drawer-mapper';
console.log(mapDrawer([{boxId:'A',row:1,column:1}],[{id:'DEMO',position:null}]));
```

Only listed slots exist. A null position means unplaced. Repeated IDs and multiple occupants require review. Coordinates refer to slots, not pixels.

[TypeScript](index.d.ts) · [ESM](examples/basic.mjs)

## Development

Run from the repository root with Node.js. No build or external dependencies required.

```sh
npm test
node examples/basic.mjs
```

[MIT](LICENSE)
