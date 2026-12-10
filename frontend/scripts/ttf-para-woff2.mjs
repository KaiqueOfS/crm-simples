// TTF -> WOFF2 sem dependências (Brotli nativo do Node). Uso: node scripts/ttf-para-woff2.mjs entrada.ttf saida.woff2
// glyf/loca ficam sem a transformação do WOFF2 (versão 3, permitida pela especificação): o arquivo cai ~50%.
import { readFileSync, writeFileSync } from "node:fs";
import zlib from "node:zlib";
const [,, entrada, saida] = process.argv;
const ttf = readFileSync(entrada);
const numTabelas = ttf.readUInt16BE(4);
const flavor = ttf.readUInt32BE(0);
let tabelas = [];
for (let i = 0; i < numTabelas; i++) {
  const o = 12 + i * 16;
  const tag = ttf.toString("latin1", o, o + 4);
  const off = ttf.readUInt32BE(o + 8), len = ttf.readUInt32BE(o + 12);
  tabelas.push({ tag, dados: ttf.subarray(off, off + len), len });
}
// loca logo depois de glyf
const iGlyf = tabelas.findIndex((t) => t.tag === "glyf"), iLoca = tabelas.findIndex((t) => t.tag === "loca");
if (process.env.V !== "1" && iGlyf >= 0 && iLoca >= 0) { const [loca] = tabelas.splice(iLoca, 1); tabelas.splice(tabelas.findIndex((t) => t.tag === "glyf") + 1, 0, loca); }
const conhecidas = ["cmap","head","hhea","hmtx","maxp","name","OS/2","post","cvt ","fpgm","glyf","loca","prep","CFF ","VORG","EBDT","EBLC","gasp","hdmx","kern","LTSH","PCLT","VDMX","vhea","vmtx","BASE","GDEF","GPOS","GSUB","EBSC","JSTF","MATH","CBDT","CBLC","COLR","CPAL","SVG ","sbix","acnt","avar","bdat","bloc","bsln","cvar","fdsc","feat","fmtx","fvar","gvar","hsty","just","lcar","mtx ","morx","opbd","prop","trak","Zapf","Silf","Glat","Gloc","Feat","Sill"];
conhecidas[52] = "mort"; conhecidas[53] = "morx";
function base128(n) { const b = []; do { b.unshift(n & 0x7f); n = Math.floor(n / 128); } while (n > 0); return Buffer.from(b.map((v, i) => (i < b.length - 1 ? v | 0x80 : v))); }
const dir = [];
for (const t of tabelas) {
  const idx = conhecidas.indexOf(t.tag);
  const transf = t.tag === "glyf" || t.tag === "loca" ? 3 : 0; // 3 = sem transformacao para glyf/loca
  const flags = (idx >= 0 ? idx : 63) | (transf << 6);
  dir.push(Buffer.from([flags]));
  if (idx < 0) dir.push(Buffer.from(t.tag, "latin1"));
  dir.push(base128(t.len));
}
const diretorio = Buffer.concat(dir);
const fluxo = Buffer.concat(tabelas.map((t) => t.dados));
const comprimido = zlib.brotliCompressSync(fluxo, { params: {
  [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_LGWIN]: 24,
  ...(process.env.V === "4" ? {} : { [zlib.constants.BROTLI_PARAM_MODE]: zlib.constants.BROTLI_MODE_FONT, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: fluxo.length }) } });
const pad4 = (n) => (n + 3) & ~3;
const totalSfnt = 12 + 16 * tabelas.length + tabelas.reduce((s, t) => s + pad4(t.len), 0);
const cab = Buffer.alloc(48);
cab.write("wOF2", 0, "latin1"); cab.writeUInt32BE(flavor, 4);
const totalArquivo = pad4(48 + diretorio.length + comprimido.length);
const compPad = Buffer.concat([comprimido, Buffer.alloc(totalArquivo - (48 + diretorio.length + comprimido.length))]);
cab.writeUInt32BE(48 + diretorio.length + compPad.length, 8);
cab.writeUInt16BE(tabelas.length, 12); cab.writeUInt16BE(0, 14);
cab.writeUInt32BE(totalSfnt, 16); cab.writeUInt32BE(comprimido.length, 20);
cab.writeUInt16BE(1, 24); cab.writeUInt16BE(0, 26); // versao da fonte (informativa)
writeFileSync(saida, Buffer.concat([cab, diretorio, compPad]));
console.log(`${entrada}: ${ttf.length} -> ${saida}: ${48 + diretorio.length + compPad.length} bytes (${tabelas.length} tabelas)`);
