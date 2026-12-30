# Besiege Viewer

Public issue tracker and notes for [BsgView.app](https://bsgview.app), an online viewer for saved Besiege machines (`.bsg` files). This repository is where its bugs are reported, discussions are held and the formats the viewer reads are written down.

## Bug reports and discussions

- [Open an issue](https://github.com/Jagailo/BesiegeViewer/issues/new): a machine that is drawn wrongly, a block that is missing, a link that does not open. A `.bsg` file or a share link that shows the problem helps more than a description.
- [Start a discussion](https://github.com/Jagailo/BesiegeViewer/discussions): questions, ideas for the viewer, anything that is not a bug report.

## The machine code in a `?m=` link

A machine can travel inside a link: `https://bsgview.app/?m=<code>`. The viewer decodes the machine from the address itself, so nothing is uploaded and no file has to be sent along.

The code is `<codec letter><base64url payload>`:

1. Take the `.bsg` XML as text, encode it as UTF-8 and compress it. The letter says how: `z` deflate-raw (what the viewer writes), `d` deflate (zlib), `g` gzip, `r` no compression (plain UTF-8 XML).
2. Write the bytes in base64url: the base64 alphabet with `-` and `_` instead of `+` and `/`, no `=` padding. It needs no escaping in a query string.

The code is about 11 % of the `.bsg` file size. The viewer reads all four letters; `z` is the smallest and is what it produces itself.

The viewer and `share-code.mjs` drop the insignificant whitespace of the XML before deflating: whitespace-only text between tags, whitespace inside a tag outside attribute values, the space right after `<` and right before `>`. Attribute values, comments, CDATA and the `<?xml ... ?>` declaration are copied as they are. That pass is optional: it saves about 6 % of the code, and the viewer decodes indented XML as it is. `r` skips the compression and the whitespace pass both.

A 75 KB machine becomes a link of this shape:

```
https://bsgview.app/?m=z7VZNb9tGEPwV2lXb...
```

### Making the parameter from a `.bsg` file

`share-code.mjs` in this repository does both steps and, like the viewer, the optional whitespace pass. Node 18 or newer, no dependencies:

```
node share-code.mjs "C:\path\to\machine.bsg"
```

It prints the code and the finished link:

```
code: z7VZNb9tGEPwV2lXb...
link: https://bsgview.app/?m=z7VZNb9tGEPwV2lXb...
```

`--code-only` prints the parameter alone, for a script:

```
node share-code.mjs machine.bsg --code-only
```

The script refuses a file that does not start with `<` or has no `<Machine` root element: the same check the viewer makes when XML is pasted into its field.

### A code without a compressor

`r` needs no zlib: it is the letter `r` followed by base64url of the UTF-8 text of the `.bsg`, with or without the whitespace pass (Node):

```js
const xml = require('node:fs').readFileSync('machine.bsg');
const code = 'r' + Buffer.from(xml).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
```

An `r` code is about 1.33 times the file size, ten times the `z` code, so it suits small machines and reimplementations without a compressor.

### Notes

- A big machine makes a long link: a 1 MB `.bsg` becomes a code of about 110 000 characters. Chat programs and forums may cut such a link; a file or a Steam Workshop item (`https://bsgview.app/?w=<id>`) is better then.
- `?m=` is the machine itself: the viewer replaces that parameter when another machine is opened, and saves the machine back as a `<Machine name="...">.bsg` file with the Save button.
- A `.bsg` stores no level, so the build zone type of a machine comes from its DLC blocks.

## Licence and attribution

BsgView.app is a fan-made viewer for [Besiege](https://store.steampowered.com/app/346010/Besiege/) and is not affiliated with or endorsed by [Spiderling Studios](https://www.spiderlingstudios.com/). All rights to the game and its content are reserved by their respective owners.
