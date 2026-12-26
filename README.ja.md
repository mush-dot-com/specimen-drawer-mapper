# specimen-drawer-mapper

[English](README.md)

標本の配置と箱内の使用可能なマスを照合します。

## 導入と使用例

```sh
npm install https://github.com/mush-dot-com/specimen-drawer-mapper/archive/refs/tags/v0.1.0.tar.gz
```

```js
import { mapDrawer } from 'specimen-drawer-mapper';
console.log(mapDrawer([{boxId:'A',row:1,column:1}],[{id:'DEMO',position:null}]));
```

一覧にないマスは対象外、位置がnullなら未配置です。ID重複と同一マスの複数占有を区別します。座標は行列で指定します。

[TypeScript](index.d.ts) · [ESM](examples/basic.mjs)

## 開発

Node.jsでリポジトリのルートから実行できます。外部依存やビルドは不要です。

```sh
npm test
node examples/basic.mjs
```

[MIT](LICENSE)
