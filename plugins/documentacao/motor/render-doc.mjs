#!/usr/bin/env node
// Renderiza um documento de negócio (ata, proposta, cronograma, relatório, termo de entrega)
// escrito em Markdown com front matter YAML, no layout editorial padrão.
//
// Uso:
//   node render-doc.mjs <arquivo.md> [--saida arquivo.pdf] [--html] [--estrito] [--verificar]
//
//   --saida      caminho do PDF (padrão: mesmo nome do .md, com extensão .pdf)
//   --html       grava também o HTML intermediário (para depurar o layout)
//   --estrito    falha (exit 2) se houver avisos: marcas [?…], totais que não batem etc.
//   --verificar  só valida o Markdown e os totais, sem gerar PDF
//
// Componentes (blocos cercados): ```cards  ```gantt  ```aceite  ```mermaid
// Inline: {{PROVISÓRIO}} {{ok:Concluído}} {{pendente:…}} {{erro:…}} {{info:…}}  ·  [?trecho a confirmar]

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { Marked } from "marked";
import hljs from "highlight.js";
import YAML from "yaml";
import puppeteer from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import { encontrarNavegador, ARGS_NAVEGADOR } from "./lib/navegador.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ASSETS = path.join(__dirname, "assets");

// ---------------------------------------------------------------- utilidades

const esc = (s) =>
  String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const semTags = (s) => String(s ?? "").replace(/<[^>]+>/g, "");
const fmtNum = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, "")).replace(".", ",");
const quase = (a, b) => Math.abs(a - b) < 0.011;

function parseArgs(argv) {
  const a = { arquivo: null, saida: null, html: false, estrito: false, verificar: false };
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v === "--saida" || v === "-o") a.saida = argv[++i];
    else if (v === "--html") a.html = true;
    else if (v === "--estrito") a.estrito = true;
    else if (v === "--verificar") a.verificar = true;
    else if (v === "--help" || v === "-h") a.help = true;
    else if (!a.arquivo) a.arquivo = v;
  }
  return a;
}

function lerFrontMatter(texto) {
  const m = /^﻿?---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(texto);
  if (!m) return { dados: {}, corpo: texto };
  return { dados: YAML.parse(m[1]) || {}, corpo: texto.slice(m[0].length) };
}

// Valor numérico de uma célula: horas ("20h (2,5 dias)"), moeda ("R$ 1.234,56"), percentual ou número.
function lerValor(texto) {
  const t = semTags(texto).replace(/ /g, " ").trim();
  let m = /R\$\s*(-?[\d.]+(?:,\d+)?)/.exec(t);
  if (m) return { tipo: "moeda", valor: Number(m[1].replace(/\./g, "").replace(",", ".")) };
  m = /^~?\s*(-?\d+(?:[.,]\d+)?)\s*h\b/i.exec(t);
  if (m) {
    const horas = Number(m[1].replace(",", "."));
    const d = /\((\d+(?:[.,]\d+)?)\s*dias?\)/i.exec(t);
    return { tipo: "horas", valor: horas, dias: d ? Number(d[1].replace(",", ".")) : null };
  }
  m = /^(-?\d+(?:,\d+)?)\s*%$/.exec(t);
  if (m) return { tipo: "pct", valor: Number(m[1].replace(",", ".")) };
  m = /^-?\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^-?\d+(?:,\d+)?$/.exec(t);
  if (m) return { tipo: "num", valor: Number(t.replace(/\./g, "").replace(",", ".")) };
  return null;
}

// ---------------------------------------------------------------- componentes

function renderCards(yamlTexto, avisos) {
  let itens;
  try { itens = YAML.parse(yamlTexto); } catch (e) { avisos.push(`cards: YAML inválido (${e.message})`); return ""; }
  if (!Array.isArray(itens)) { avisos.push("cards: esperado uma lista"); return ""; }
  const ricos = itens.some((c) => c.titulo || c.texto);
  const html = itens.map((c) => {
    if (ricos) {
      return `<div class="card card-rico${c.destaque ? " destaque" : ""}">
        ${c.etiqueta ? `<span class="badge badge-ok">${esc(c.etiqueta)}</span>` : ""}
        ${c.titulo ? `<h4>${esc(c.titulo)}</h4>` : ""}
        ${c.valor != null ? `<div class="card-valor">${esc(c.valor)}${c.unidade ? `<small>${esc(c.unidade)}</small>` : ""}</div>` : ""}
        ${c.texto ? `<p>${esc(c.texto)}</p>` : ""}
        ${c.nota ? `<p class="card-nota">${esc(c.nota)}</p>` : ""}
      </div>`;
    }
    return `<div class="card${c.destaque ? " destaque" : ""}">
      <div class="card-rotulo">${esc(c.rotulo ?? "")}</div>
      <div class="card-valor">${esc(c.valor ?? "")}${c.unidade ? `<small>${esc(c.unidade)}</small>` : ""}</div>
      ${c.nota ? `<div class="card-nota">${esc(c.nota)}</div>` : ""}
    </div>`;
  }).join("");
  return `<div class="cards ${ricos ? "cards-ricos" : ""}" style="--n:${Math.min(itens.length, ricos ? 2 : 4)}">${html}</div>`;
}

const CORES_GANTT = ["#2E4655", "#3F6E4C", "#B5602A", "#6B5B95", "#8A8A7A"];

function renderGantt(yamlTexto, avisos) {
  let g;
  try { g = YAML.parse(yamlTexto); } catch (e) { avisos.push(`gantt: YAML inválido (${e.message})`); return ""; }
  const horasPorColuna = g.horasPorColuna ?? g.horasPorSemana ?? 40;
  const grupos = g.grupos || {};
  Object.keys(grupos).forEach((k, i) => { grupos[k].cor ||= CORES_GANTT[i % CORES_GANTT.length]; });

  // Agenda: sem "inicio", a tarefa começa quando a anterior termina; "paralelo: true" começa junto com a anterior.
  let cursor = 1, inicioAnterior = 1;
  const tarefas = (g.tarefas || []).map((t, i) => {
    const duracao = t.duracao ?? (t.horas != null ? t.horas / horasPorColuna : null);
    if (duracao == null) avisos.push(`gantt: tarefa "${t.nome}" sem "duracao" nem "horas"`);
    const inicio = t.inicio ?? (t.paralelo && i > 0 ? inicioAnterior : cursor);
    inicioAnterior = inicio;
    cursor = Math.max(cursor, inicio + (duracao || 0));
    return { ...t, inicio, duracao: duracao || 0 };
  });
  const fim = Math.max(1, ...tarefas.map((t) => t.inicio + t.duracao - 1));
  const colunas = g.colunas ?? Math.ceil(fim - 1e-9);
  for (const t of tarefas) {
    if (t.inicio < 1 || t.inicio + t.duracao - 1 > colunas + 1e-9)
      avisos.push(`gantt: tarefa "${t.nome}" passa do limite de ${colunas} colunas`);
    if (t.grupo && !grupos[t.grupo]) avisos.push(`gantt: grupo "${t.grupo}" não declarado em "grupos"`);
  }
  const rotulo = g.rotulo ?? "Sem.";
  const cab = Array.from({ length: colunas }, (_, i) => `<span>${esc(rotulo)}<b>${i + 1}</b></span>`).join("");
  const grade = `<div class="gantt-grade">${"<i></i>".repeat(colunas)}</div>`;

  const linhas = tarefas.map((t) => {
    const cor = grupos[t.grupo]?.cor || CORES_GANTT[0];
    const left = ((t.inicio - 1) / colunas) * 100;
    const width = Math.max((t.duracao / colunas) * 100, 0.8);
    const titulo = t.horas != null ? `${fmtNum(t.horas)}h` : "";
    return `<tr>
      <td class="gantt-tarefa"><strong>${esc(t.nome)}</strong>${t.badge ? `<span class="badge badge-aviso">${esc(t.badge)}</span>` : ""}${t.desc ? `<span class="gantt-desc">${esc(t.desc)}</span>` : ""}</td>
      <td class="gantt-trilha">${grade}<div class="gantt-barra" style="left:${left}%;width:${width}%;background:${cor}" title="${titulo}"></div></td>
    </tr>`;
  }).join("");

  const legenda = Object.values(grupos).length
    ? `<div class="gantt-legenda">${Object.values(grupos).map((gr) => `<span><i style="background:${gr.cor}"></i>${esc(gr.nome)}</span>`).join("")}</div>`
    : "";
  return `<div class="gantt-wrap"><table class="gantt" style="--colunas:${colunas}">
    <thead><tr><th></th><th class="gantt-cab" style="grid-template-columns:repeat(${colunas},1fr)">${cab}</th></tr></thead>
    <tbody>${linhas}</tbody></table>${legenda}</div>`;
}

function renderAceite(yamlTexto, avisos) {
  let a;
  try { a = YAML.parse(yamlTexto) || {}; } catch (e) { avisos.push(`aceite: YAML inválido (${e.message})`); return ""; }
  const assinaturas = (a.assinaturas || []).map((s) => `
    <div class="assinatura"><div class="linha"></div><strong>${esc(s.nome || "")}</strong><span>${esc(s.papel || "")}</span></div>`).join("");
  const opcoes = (a.opcoes || []).map((o) => `<li><span class="caixa"></span>${esc(o)}</li>`).join("");
  return `<div class="aceite">
    ${a.titulo ? `<div class="aceite-titulo">${esc(a.titulo)}</div>` : ""}
    ${a.texto ? `<p>${esc(a.texto)}</p>` : ""}
    ${opcoes ? `<ul class="aceite-opcoes">${opcoes}</ul>` : ""}
    <div class="assinaturas">${assinaturas}</div>
    ${a.data !== false ? `<div class="aceite-data">${esc(a.local ? a.local + ", " : "")}Data: ____ / ____ / ________</div>` : ""}
  </div>`;
}

// ---------------------------------------------------------------- markdown

const ALERTAS = { note: "Nota", tip: "Dica", important: "Importante", warning: "Atenção", caution: "Cuidado" };
const VARIANTES = new Set(["ok", "aviso", "pendente", "erro", "info"]);

function criarMarked(ctx) {
  const { baseDir, avisos, fm } = ctx;
  const horasPorDia = fm.horasPorDia ?? 8;
  const subtotaisDoc = [];
  let secao = 0;

  const marked = new Marked({ gfm: true });
  marked.use({
    extensions: [
      {
        name: "badge", level: "inline",
        start: (src) => src.indexOf("{{"),
        tokenizer(src) {
          const m = /^\{\{(?:(\w+):)?([^{}\n]+?)\}\}/.exec(src);
          if (m) return { type: "badge", raw: m[0], variante: VARIANTES.has(m[1]) ? m[1] : "aviso", texto: m[2].trim() };
        },
        renderer: (t) => `<span class="badge badge-${t.variante}">${esc(t.texto)}</span>`,
      },
      {
        name: "duvida", level: "inline",
        start: (src) => src.indexOf("[?"),
        tokenizer(src) {
          const m = /^\[\?([^\]\n]+)\]/.exec(src);
          if (m) return { type: "duvida", raw: m[0], texto: m[1].trim() };
        },
        renderer(t) {
          avisos.push(`a confirmar: "${t.texto}"`);
          return `<mark class="duvida">${esc(t.texto)}</mark>`;
        },
      },
    ],
    renderer: {
      heading({ tokens, depth }) {
        const html = this.parser.parseInline(tokens);
        if (depth <= 2) {
          secao++;
          const num = fm.numerarSecoes === false ? "" : `<span class="num">${String(secao).padStart(2, "0")}</span>`;
          return `<h2>${num}${html}</h2>\n`;
        }
        return `<h${depth}>${html}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const l = (lang || "").trim().split(/\s+/)[0].toLowerCase();
        if (l === "cards") return renderCards(text, avisos);
        if (l === "gantt") return renderGantt(text, avisos);
        if (l === "aceite") return renderAceite(text, avisos);
        if (l === "mermaid") return `<pre class="mermaid">${esc(text)}</pre>\n`;
        const realce = l && hljs.getLanguage(l) ? hljs.highlight(text, { language: l }).value : esc(text);
        return `<pre class="codigo"><code class="hljs">${realce}</code></pre>\n`;
      },
      image({ href, title, text }) {
        let src = href;
        if (href && !/^[a-z][a-z0-9+.-]*:/i.test(href)) {
          const abs = path.resolve(baseDir, decodeURIComponent(href));
          if (!fs.existsSync(abs)) avisos.push(`imagem não encontrada: "${href}"`);
          src = pathToFileURL(abs).href;
        }
        return `<figure><img src="${esc(src)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ""}>${text ? `<figcaption>${esc(text)}</figcaption>` : ""}</figure>`;
      },
      link({ href, title, tokens }) {
        const texto = this.parser.parseInline(tokens);
        // Links para arquivos locais não funcionam no PDF: mantém só o texto.
        if (href && !/^([a-z][a-z0-9+.-]*:|#)/i.test(href)) return texto;
        return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ""}>${texto}</a>`;
      },
      blockquote({ tokens, text }) {
        const m = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n?/i.exec(text);
        if (m) {
          const tipo = m[1].toLowerCase();
          return `<div class="alert alert-${tipo}"><p class="alert-title">${ALERTAS[tipo]}</p>${this.parser.parse(marked.lexer(text.slice(m[0].length)))}</div>\n`;
        }
        return `<blockquote>${this.parser.parse(tokens)}</blockquote>\n`;
      },
      table(token) {
        const cel = (c) => this.parser.parseInline(c.tokens);
        const alinh = token.align;
        const numCols = alinh.map((a) => a === "right");
        const th = token.header.map((c, i) => `<th${numCols[i] ? ' class="n"' : ""}>${cel(c)}</th>`).join("");

        // Verificação de somas: linhas "Subtotal…" e "Total…" nas colunas alinhadas à direita.
        const acum = alinh.map(() => 0), subt = alinh.map(() => []);
        let linhasDesdeSub = alinh.map(() => 0);
        const rows = token.rows.map((r) => {
          const primeira = semTags(cel(r[0])).trim();
          const ehSub = /^subtotal\b/i.test(primeira);
          const ehTotal = !ehSub && /^total\b/i.test(primeira);
          const classe = ehSub || ehTotal ? ` class="${ehTotal ? "total" : "subtotal"}"` : "";
          const tds = r.map((c, i) => {
            const html = cel(c);
            if (numCols[i]) {
              const v = lerValor(html);
              if (v?.tipo === "horas" && v.dias != null && !quase(v.dias, v.valor / horasPorDia))
                avisos.push(`tabela: "${semTags(html)}" — ${fmtNum(v.valor)}h dá ${fmtNum(v.valor / horasPorDia)} dias (${horasPorDia}h/dia)`);
              if (v && v.tipo !== "pct") {
                if (ehSub) {
                  if (linhasDesdeSub[i] && !quase(v.valor, acum[i]))
                    avisos.push(`tabela: "${primeira}" = ${fmtNum(v.valor)}, mas a soma das linhas acima é ${fmtNum(acum[i])}`);
                  subt[i].push(v.valor); subtotaisDoc.push(v.valor); acum[i] = 0; linhasDesdeSub[i] = 0;
                } else if (ehTotal) {
                  const local = subt[i].reduce((a, b) => a + b, 0) + acum[i];
                  const doc = subtotaisDoc.reduce((a, b) => a + b, 0) + acum[i];
                  if (!quase(v.valor, local) && !quase(v.valor, doc))
                    avisos.push(`tabela: "${primeira}" = ${fmtNum(v.valor)}, mas a soma dá ${fmtNum(local)}${quase(local, doc) ? "" : ` (ou ${fmtNum(doc)} somando os subtotais do documento)`}`);
                } else { acum[i] += v.valor; linhasDesdeSub[i]++; }
              }
            }
            return `<td${numCols[i] ? ' class="n"' : alinh[i] === "center" ? ' class="c"' : ""}>${html}</td>`;
          }).join("");
          return `<tr${classe}>${tds}</tr>`;
        }).join("\n");
        const ids = token.rows.map((r) => semTags(cel(r[0])).trim()).filter((t) => t && !/^(sub)?total\b/i.test(t));
        const comId = ids.length > 0 && ids.every((t) => t.length <= 6 && !/\s/.test(t));
        const media = (i) => token.rows.reduce((a, r) => a + (r[i] ? semTags(cel(r[i])).length : 0), 0) / Math.max(token.rows.length, 1);
        const col2Titulo = comId && alinh.length >= 4 && !numCols[2] && media(1) < media(2);
        const classes = [comId && "com-id", col2Titulo && "col2-titulo"].filter(Boolean).join(" ");
        return `<div class="tabela"><table${classes ? ` class="${classes}"` : ""}><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });
  return marked;
}

// ---------------------------------------------------------------- HTML

function inlineSimples(v, avisos) {
  return esc(v).replace(/\[\?([^\]]+)\]/g, (_, t) => {
    avisos.push(`a confirmar: "${t.trim()}"`);
    return `<mark class="duvida">${t.trim()}</mark>`;
  });
}

function cabecalhoDocumento(fm, avisos) {
  const meta = fm.meta && typeof fm.meta === "object"
    ? Object.entries(fm.meta).filter(([, v]) => v != null && v !== "")
        .map(([k, v]) => `<div class="meta-item"><span>${esc(k)}</span><strong>${inlineSimples(v, avisos)}</strong></div>`).join("")
    : "";
  return `<header class="doc-cabecalho">
    ${fm.kicker ? `<div class="kicker">${esc(fm.kicker)}</div>` : ""}
    <h1>${inlineSimples(fm.titulo || "", avisos)}</h1>
    ${fm.subtitulo ? `<p class="subtitulo">${inlineSimples(fm.subtitulo, avisos)}</p>` : ""}
    ${meta ? `<div class="meta">${meta}</div>` : ""}
  </header>`;
}

function montarHtml(fm, corpoHtml, extraCss, avisos) {
  const fonte = (pkg, arq) => `<link rel="stylesheet" href="${pathToFileURL(require.resolve(`@fontsource/${pkg}/${arq}`)).href}">`;
  const fontes = [
    fonte("fraunces", "latin-600.css"), fonte("fraunces", "latin-700.css"),
    fonte("source-sans-3", "latin-400.css"), fonte("source-sans-3", "latin-400-italic.css"),
    fonte("source-sans-3", "latin-600.css"), fonte("source-sans-3", "latin-700.css"),
    fonte("ibm-plex-mono", "latin-400.css"), fonte("ibm-plex-mono", "latin-500.css"), fonte("ibm-plex-mono", "latin-600.css"),
  ].join("\n");
  const temMermaid = corpoHtml.includes('class="mermaid"');
  const cores = fm.cores || {};
  const vars = `:root{${cores.primaria ? `--primaria:${cores.primaria};` : ""}${cores.destaque ? `--destaque:${cores.destaque};` : ""}}`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(fm.titulo || "")}</title>
${fontes}
<link rel="stylesheet" href="${pathToFileURL(require.resolve("highlight.js/styles/github.css")).href}">
<style>${fs.readFileSync(path.join(ASSETS, "editorial.css"), "utf8")}${vars}${extraCss}</style>
${temMermaid ? `<script src="${pathToFileURL(require.resolve("mermaid/dist/mermaid.min.js")).href}"></script>` : ""}
</head><body class="tipo-${esc(fm.tipo || "documento")}">
${cabecalhoDocumento(fm, avisos)}
<main>${corpoHtml}</main>
<script>
window.__pronto = (async () => {
  if (window.mermaid) {
    mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "loose", fontFamily: "Source Sans 3, sans-serif" });
    try { await mermaid.run({ querySelector: "pre.mermaid" }); } catch (e) { console.error("mermaid: " + e.message); }
  }
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  await document.fonts.ready;
  return true;
})();
</script></body></html>`;
}

function templateRodape(fm) {
  const r = Array.isArray(fm.rodape) ? fm.rodape : [fm.rodape ?? fm.titulo ?? "", ""];
  const estilo = "font-family:'IBM Plex Mono','SF Mono',Menlo,Consolas,monospace;font-size:6.5pt;color:#8a8a7a;letter-spacing:0.02em;";
  return `<div style="width:100%;margin:0 20mm;padding-top:2.5mm;border-top:0.5pt solid #dcd9c8;display:flex;justify-content:space-between;${estilo}">
    <span>${esc(r[0] || "")}</span><span>${r[1] ? esc(r[1]) + " &nbsp;·&nbsp; " : ""}<span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
}

// ---------------------------------------------------------------- principal

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.arquivo) {
    console.log("Uso: node render-doc.mjs <arquivo.md> [--saida arquivo.pdf] [--html] [--estrito] [--verificar]");
    process.exit(args.help ? 0 : 1);
  }
  const arquivo = path.resolve(args.arquivo);
  if (!fs.existsSync(arquivo)) throw new Error(`Arquivo não encontrado: ${arquivo}`);
  const { dados: fm, corpo } = lerFrontMatter(fs.readFileSync(arquivo, "utf8"));
  const avisos = [];

  let md = corpo;
  if (!fm.titulo) {
    const h1 = /^#\s+(.+)$/m.exec(md);
    if (h1) { fm.titulo = h1[1].trim(); md = md.replace(h1[0], ""); }
    else avisos.push('front matter sem "titulo"');
  }
  const marked = criarMarked({ baseDir: path.dirname(arquivo), avisos, fm });
  const corpoHtml = marked.parse(md);

  const cssExtra = fm.css ? fs.readFileSync(path.resolve(path.dirname(arquivo), fm.css), "utf8") : "";
  const html = montarHtml(fm, corpoHtml, cssExtra, avisos);
  const saida = path.resolve(args.saida || arquivo.replace(/\.(md|markdown)$/i, "") + ".pdf");

  if (!args.verificar) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "render-doc-"));
    const arqHtml = path.join(tmp, "doc.html");
    fs.writeFileSync(arqHtml, html, "utf8");
    if (args.html) fs.writeFileSync(saida.replace(/\.pdf$/i, ".html"), html, "utf8");
    const browser = await puppeteer.launch({ executablePath: encontrarNavegador(), headless: true, args: ARGS_NAVEGADOR });
    try {
      const page = await browser.newPage();
      page.on("console", (m) => m.type() === "error" && avisos.push(`navegador: ${m.text()}`));
      await page.goto(pathToFileURL(arqHtml).href, { waitUntil: "load", timeout: 120000 });
      await page.evaluate(() => window.__pronto ?? true);
      const pdf = await page.pdf({
        format: fm.formato || "A4",
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: templateRodape(fm),
        margin: { top: "16mm", right: "20mm", bottom: "18mm", left: "20mm" },
        outline: true,
        tagged: true,
      });
      fs.mkdirSync(path.dirname(saida), { recursive: true });
      fs.writeFileSync(saida, pdf);
      const paginas = (await PDFDocument.load(pdf)).getPageCount();
      console.log(`PDF gerado: ${saida} (${paginas} páginas)`);
    } finally {
      await browser.close();
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } else {
    console.log(`Verificado: ${arquivo}`);
  }

  const unicos = [...new Set(avisos)];
  avisos.length = 0; avisos.push(...unicos);
  if (avisos.length) {
    console.log(`\nAvisos (${avisos.length}):`);
    for (const a of avisos) console.log(`  - ${a}`);
    if (args.estrito) process.exit(2);
  } else {
    console.log("Sem avisos.");
  }
}

main().catch((e) => { console.error(`Erro: ${e.message}`); process.exit(1); });
