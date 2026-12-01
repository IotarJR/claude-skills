#!/usr/bin/env node
// Converte documentação Markdown em PDF profissional (capa, sumário, cabeçalho/rodapé,
// realce de código, Mermaid) usando o Chrome/Edge já instalado na máquina.
//
// Uso:
//   node build-pdf.mjs --init                 cria pdf.config.json de exemplo no diretório atual
//   node build-pdf.mjs [--config arquivo]     gera o(s) PDF(s) (padrão: ./pdf.config.json)
//
// Variáveis de ambiente: CHROME_PATH (caminho do navegador, opcional)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { Marked } from "marked";
import hljs from "highlight.js";
import puppeteer from "puppeteer-core";
import { PDFDocument } from "pdf-lib";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const ASSETS = path.resolve(__dirname, "..", "assets");

// ---------------------------------------------------------------- configuração

const CONFIG_PADRAO = {
  titulo: "Documentação Técnica",
  projeto: "",
  cliente: "",
  empresa: "",
  autor: "",
  versao: "1.0",
  data: "auto",
  logo: "",
  corPrimaria: "#1F3A5F",
  corSecundaria: "#2E86AB",
  entrada: "docs",
  arquivos: [],
  ignorar: [],
  saida: "dist/Documentacao.pdf",
  modo: "unico",
  sumario: true,
  sumarioNiveis: 2,
  confidencial: "",
  formato: "A4",
  css: "",
};

function parseArgs(argv) {
  const args = { config: "pdf.config.json", init: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--init") args.init = true;
    else if (a === "--config" || a === "-c") args.config = argv[++i];
    else if (a === "--help" || a === "-h") args.help = true;
  }
  return args;
}

function inferirNomeProjeto(dir) {
  try {
    const sln = fs.readdirSync(dir).find((f) => /\.(sln|slnx)$/i.test(f));
    if (sln) return path.basename(sln).replace(/\.(sln|slnx)$/i, "");
    const pkg = path.join(dir, "package.json");
    if (fs.existsSync(pkg)) return JSON.parse(fs.readFileSync(pkg, "utf8")).name || path.basename(dir);
  } catch {}
  return path.basename(dir);
}

function initConfig(destino) {
  if (fs.existsSync(destino)) {
    console.error(`Já existe: ${destino}`);
    process.exit(1);
  }
  const cwd = path.dirname(path.resolve(destino));
  const entrada = ["docs", "doc", "documentacao", "documentation"].find((d) =>
    fs.existsSync(path.join(cwd, d))
  ) || "docs";
  const cfg = { ...CONFIG_PADRAO, projeto: inferirNomeProjeto(cwd), entrada };
  fs.writeFileSync(destino, JSON.stringify(cfg, null, 2) + "\n", "utf8");
  console.log(`Criado ${destino}. Preencha cliente, empresa e logo antes de gerar.`);
}

// ---------------------------------------------------------------- navegador

function encontrarNavegador() {
  const env = process.env.CHROME_PATH || process.env.PUPPETEER_EXECUTABLE_PATH;
  if (env && fs.existsSync(env)) return env;

  const candidatos = [];
  if (process.platform === "win32") {
    const bases = [process.env["PROGRAMFILES"], process.env["PROGRAMFILES(X86)"], process.env["LOCALAPPDATA"]].filter(Boolean);
    for (const b of bases) {
      candidatos.push(path.join(b, "Google", "Chrome", "Application", "chrome.exe"));
      candidatos.push(path.join(b, "Microsoft", "Edge", "Application", "msedge.exe"));
    }
  } else if (process.platform === "darwin") {
    candidatos.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Chromium.app/Contents/MacOS/Chromium"
    );
  } else {
    for (const bin of ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"]) {
      try {
        const p = execSync(`command -v ${bin}`, { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
        if (p) candidatos.push(p);
      } catch {}
    }
  }
  const achado = candidatos.find((c) => fs.existsSync(c));
  if (!achado) {
    throw new Error(
      "Nenhum Chrome/Edge encontrado. Instale o Google Chrome ou defina CHROME_PATH com o caminho do executável."
    );
  }
  return achado;
}

// ---------------------------------------------------------------- markdown

const escapar = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function slugify(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[`*_~[\]()]/g, "")
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

function idArquivo(arquivo) {
  return slugify(path.basename(arquivo, path.extname(arquivo))) || "doc";
}

function tituloDoNome(arquivo) {
  return path
    .basename(arquivo, path.extname(arquivo))
    .replace(/^\d+[-_. ]*/, "")
    .replace(/[-_]+/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());
}

// GitHub alerts: > [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION]
const ALERTAS = { note: "Nota", tip: "Dica", important: "Importante", warning: "Atenção", caution: "Cuidado" };

function converterMarkdown(arquivo, mapaArquivos, avisos) {
  const fileId = mapaArquivos.get(path.resolve(arquivo));
  const baseDir = path.dirname(arquivo);
  const titulos = [];
  const contagem = new Map();

  const idUnico = (slug) => {
    const n = contagem.get(slug) || 0;
    contagem.set(slug, n + 1);
    return n ? `${slug}-${n}` : slug;
  };

  const resolverLink = (href) => {
    if (!href || /^[a-z][a-z0-9+.-]*:/i.test(href)) return href; // http:, mailto:, etc.
    if (href.startsWith("#")) return `#${fileId}--${slugify(decodeURIComponent(href.slice(1)))}`;
    const [p, hash] = href.split("#");
    const alvo = path.resolve(baseDir, decodeURIComponent(p));
    if (mapaArquivos.has(alvo)) {
      const id = mapaArquivos.get(alvo);
      return hash ? `#${id}--${slugify(decodeURIComponent(hash))}` : `#${id}`;
    }
    avisos.push(`${path.basename(arquivo)}: link local "${href}" não aponta para um documento incluído no PDF`);
    return href;
  };

  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth, text }) {
        const html = this.parser.parseInline(tokens);
        const id = `${fileId}--${idUnico(slugify(text))}`;
        titulos.push({ depth, id, html });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      code({ text, lang }) {
        const linguagem = (lang || "").trim().split(/\s+/)[0].toLowerCase();
        if (linguagem === "mermaid") return `<pre class="mermaid">${escapar(text)}</pre>\n`;
        const valida = linguagem && hljs.getLanguage(linguagem);
        const realce = valida ? hljs.highlight(text, { language: linguagem }).value : escapar(text);
        const rotulo = linguagem ? `<span class="code-lang">${escapar(linguagem)}</span>` : "";
        return `<div class="code-block">${rotulo}<pre><code class="hljs">${realce}</code></pre></div>\n`;
      },
      image({ href, title, text }) {
        let src = href;
        if (href && !/^[a-z][a-z0-9+.-]*:/i.test(href)) {
          const abs = path.resolve(baseDir, decodeURIComponent(href));
          if (!fs.existsSync(abs)) avisos.push(`${path.basename(arquivo)}: imagem não encontrada "${href}"`);
          src = pathToFileURL(abs).href;
        }
        const t = title ? ` title="${escapar(title)}"` : "";
        const legenda = text ? `<figcaption>${escapar(text)}</figcaption>` : "";
        return `<figure><img src="${escapar(src)}" alt="${escapar(text || "")}"${t}>${legenda}</figure>`;
      },
      link({ href, title, tokens }) {
        const t = title ? ` title="${escapar(title)}"` : "";
        return `<a href="${escapar(resolverLink(href))}"${t}>${this.parser.parseInline(tokens)}</a>`;
      },
      blockquote({ tokens, text }) {
        const m = /^\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*\n?/i.exec(text);
        if (m) {
          const tipo = m[1].toLowerCase();
          // reprocessa com o mesmo renderer para manter links/código consistentes
          const corpo = this.parser.parse(marked.lexer(text.slice(m[0].length)));
          return `<div class="alert alert-${tipo}"><p class="alert-title">${ALERTAS[tipo]}</p>${corpo}</div>\n`;
        }
        return `<blockquote>${this.parser.parse(tokens)}</blockquote>\n`;
      },
    },
  });

  const md = fs.readFileSync(arquivo, "utf8").replace(/^﻿/, "");
  let html = marked.parse(md);

  let tituloCapitulo = titulos.find((t) => t.depth === 1)?.html;
  if (!tituloCapitulo) {
    tituloCapitulo = escapar(tituloDoNome(arquivo));
    titulos.unshift({ depth: 1, id: `${fileId}--titulo`, html: tituloCapitulo });
    html = `<h1 id="${fileId}--titulo">${tituloCapitulo}</h1>\n${html}`;
  }
  return { fileId, html, titulos, tituloCapitulo };
}

// ---------------------------------------------------------------- HTML

function dataPorExtenso(cfg) {
  if (cfg.data && cfg.data !== "auto") return cfg.data;
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
}

function dataUri(arquivo) {
  const ext = path.extname(arquivo).slice(1).toLowerCase();
  const mime = ext === "svg" ? "image/svg+xml" : ext === "jpg" ? "image/jpeg" : `image/${ext}`;
  return `data:${mime};base64,${fs.readFileSync(arquivo).toString("base64")}`;
}

function variaveisCss(cfg) {
  return `:root{--cor-primaria:${cfg.corPrimaria};--cor-secundaria:${cfg.corSecundaria};}`;
}

function cssExtra(cfg, raiz) {
  if (!cfg.css) return "";
  const p = path.resolve(raiz, cfg.css);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
}

function htmlCapa(cfg, raiz, tituloDoc) {
  let logo = "";
  if (cfg.logo) {
    const p = path.resolve(raiz, cfg.logo);
    if (fs.existsSync(p)) logo = `<img class="capa-logo" src="${dataUri(p)}" alt="">`;
    else console.warn(`Aviso: logo não encontrado em ${p}`);
  }
  const linha = (rotulo, valor) =>
    valor ? `<div class="meta-item"><span class="meta-rotulo">${rotulo}</span><span class="meta-valor">${escapar(valor)}</span></div>` : "";

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<style>${variaveisCss(cfg)}${fs.readFileSync(path.join(ASSETS, "capa.css"), "utf8")}${cssExtra(cfg, raiz)}</style></head>
<body><div class="capa">
  <div class="capa-faixa"></div>
  <div class="capa-topo">${logo}${cfg.empresa && !logo ? `<div class="capa-empresa">${escapar(cfg.empresa)}</div>` : ""}</div>
  <div class="capa-centro">
    <div class="capa-kicker">${escapar(cfg.projeto || "")}</div>
    <h1 class="capa-titulo">${escapar(tituloDoc)}</h1>
    ${cfg.cliente ? `<div class="capa-cliente">Preparado para <strong>${escapar(cfg.cliente)}</strong></div>` : ""}
  </div>
  <div class="capa-meta">
    ${linha("Versão", cfg.versao)}
    ${linha("Data", dataPorExtenso(cfg))}
    ${linha("Autor", cfg.autor)}
  </div>
  ${cfg.confidencial ? `<div class="capa-confidencial">${escapar(cfg.confidencial)}</div>` : ""}
</div></body></html>`;
}

function htmlSumario(capitulos, niveis) {
  const itens = capitulos
    .flatMap((c) => c.titulos.filter((t) => t.depth <= niveis))
    .map((t) => `<li class="toc-n${t.depth}"><a href="#${t.id}">${t.html.replace(/<a [^>]*>|<\/a>/g, "")}</a></li>`)
    .join("\n");
  return `<nav class="sumario"><h1 class="sumario-titulo">Sumário</h1><ol>${itens}</ol></nav>`;
}

function htmlCorpo(cfg, raiz, capitulos, comSumario) {
  const hljsCss = fs.readFileSync(require.resolve("highlight.js/styles/github.css"), "utf8");
  const temMermaid = capitulos.some((c) => c.html.includes('class="mermaid"'));
  const mermaidJs = temMermaid ? pathToFileURL(require.resolve("mermaid/dist/mermaid.min.js")).href : "";
  const corpo = capitulos
    .map((c) => `<section class="capitulo" id="${c.fileId}">\n${c.html}\n</section>`)
    .join("\n");

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>${escapar(cfg.titulo)}</title>
<style>${variaveisCss(cfg)}${hljsCss}${fs.readFileSync(path.join(ASSETS, "estilo.css"), "utf8")}${cssExtra(cfg, raiz)}</style>
${temMermaid ? `<script src="${mermaidJs}"></script>` : ""}
</head><body>
${comSumario ? htmlSumario(capitulos, cfg.sumarioNiveis) : ""}
${corpo}
<script>
window.__pronto = (async () => {
  if (window.mermaid) {
    mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "loose", fontFamily: getComputedStyle(document.body).fontFamily });
    try { await mermaid.run({ querySelector: "pre.mermaid" }); } catch (e) { console.error("mermaid: " + e.message); }
  }
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  await document.fonts.ready;
  return true;
})();
</script>
</body></html>`;
}

function templateCabecalho(cfg) {
  const esq = escapar([cfg.projeto, cfg.titulo].filter(Boolean).join(" — "));
  const dir = escapar(cfg.confidencial || cfg.cliente || "");
  return `<div style="width:100%;font-size:7.5pt;font-family:'Segoe UI',Arial,sans-serif;color:#6b7280;
    margin:0 18mm;padding-bottom:3mm;border-bottom:0.5pt solid #d1d5db;display:flex;justify-content:space-between;">
    <span>${esq}</span><span>${dir}</span></div>`;
}

function templateRodape(cfg) {
  const esq = escapar([cfg.empresa, cfg.versao ? `v${cfg.versao}` : ""].filter(Boolean).join(" · "));
  return `<div style="width:100%;font-size:7.5pt;font-family:'Segoe UI',Arial,sans-serif;color:#6b7280;
    margin:0 18mm;display:flex;justify-content:space-between;">
    <span>${esq}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;
}

// ---------------------------------------------------------------- PDF

async function renderizar(browser, html, opcoes, tmpDir, nome) {
  const arquivoHtml = path.join(tmpDir, `${nome}.html`);
  fs.writeFileSync(arquivoHtml, html, "utf8");
  const page = await browser.newPage();
  const erros = [];
  page.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  await page.goto(pathToFileURL(arquivoHtml).href, { waitUntil: "load", timeout: 120000 });
  await page.evaluate(() => window.__pronto ?? true);
  const pdf = await page.pdf({ printBackground: true, preferCSSPageSize: false, ...opcoes });
  await page.close();
  for (const e of erros) console.warn(`Aviso (${nome}): ${e}`);
  return pdf;
}

async function gerarPdf(browser, cfg, raiz, capitulos, saida, tituloDoc, tmpDir) {
  const formato = cfg.formato || "A4";
  const capaPdf = await renderizar(browser, htmlCapa(cfg, raiz, tituloDoc), {
    format: formato,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
  }, tmpDir, "capa");

  const comSumario = cfg.sumario && capitulos.flatMap((c) => c.titulos).filter((t) => t.depth <= cfg.sumarioNiveis).length > 2;
  const corpoPdf = await renderizar(browser, htmlCorpo(cfg, raiz, capitulos, comSumario), {
    format: formato,
    displayHeaderFooter: true,
    headerTemplate: templateCabecalho(cfg),
    footerTemplate: templateRodape(cfg),
    margin: { top: "24mm", right: "18mm", bottom: "20mm", left: "18mm" },
    outline: true,
    tagged: true,
  }, tmpDir, "corpo");

  // Insere a capa (sem cabeçalho/rodapé) no início do corpo, preservando links e marcadores.
  const doc = await PDFDocument.load(corpoPdf);
  const capa = await PDFDocument.load(capaPdf);
  const [paginaCapa] = await doc.copyPages(capa, [0]);
  doc.insertPage(0, paginaCapa);
  doc.setTitle(tituloDoc);
  doc.setSubject([cfg.projeto, cfg.cliente].filter(Boolean).join(" — "));
  if (cfg.autor || cfg.empresa) doc.setAuthor(cfg.autor || cfg.empresa);
  doc.setCreator(cfg.empresa || "md-to-pdf");
  doc.setProducer("md-to-pdf (Claude Code skill)");

  fs.mkdirSync(path.dirname(saida), { recursive: true });
  fs.writeFileSync(saida, await doc.save());
  return doc.getPageCount();
}

function listarArquivos(cfg, raiz) {
  const dirEntrada = path.resolve(raiz, cfg.entrada);
  if (cfg.arquivos?.length) {
    return cfg.arquivos.map((f) => {
      const p = path.resolve(dirEntrada, f);
      if (!fs.existsSync(p)) throw new Error(`Arquivo listado em "arquivos" não existe: ${p}`);
      return p;
    });
  }
  if (!fs.existsSync(dirEntrada)) throw new Error(`Pasta de entrada não existe: ${dirEntrada}`);
  const ignorar = new Set((cfg.ignorar || []).map((f) => f.toLowerCase()));
  const saida = [];
  const visitar = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "pt-BR", { numeric: true }))) {
      const p = path.join(dir, e.name);
      const rel = path.relative(dirEntrada, p).replace(/\\/g, "/").toLowerCase();
      if (ignorar.has(rel) || ignorar.has(e.name.toLowerCase())) continue;
      if (e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules") visitar(p);
      else if (e.isFile() && /\.(md|markdown)$/i.test(e.name)) saida.push(p);
    }
  };
  visitar(dirEntrada);
  return saida;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Uso: node build-pdf.mjs [--init] [--config pdf.config.json]");
    return;
  }
  if (args.init) return initConfig(path.resolve(args.config));

  const caminhoConfig = path.resolve(args.config);
  if (!fs.existsSync(caminhoConfig)) {
    console.error(`Config não encontrada: ${caminhoConfig}\nRode com --init para criar uma.`);
    process.exit(1);
  }
  const raiz = path.dirname(caminhoConfig);
  const cfg = { ...CONFIG_PADRAO, ...JSON.parse(fs.readFileSync(caminhoConfig, "utf8")) };

  const arquivos = listarArquivos(cfg, raiz);
  if (!arquivos.length) throw new Error("Nenhum arquivo .md encontrado.");

  const mapa = new Map();
  const usados = new Set();
  for (const f of arquivos) {
    let id = idArquivo(f);
    for (let n = 2; usados.has(id); n++) id = `${idArquivo(f)}-${n}`;
    usados.add(id);
    mapa.set(path.resolve(f), id);
  }

  const avisos = [];
  const capitulos = arquivos.map((f) => converterMarkdown(f, mapa, avisos));

  const navegador = encontrarNavegador();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "md-to-pdf-"));
  const browser = await puppeteer.launch({
    executablePath: navegador,
    headless: true,
    args: ["--allow-file-access-from-files", "--no-sandbox", "--disable-gpu"],
  });

  const gerados = [];
  try {
    if (cfg.modo === "por-arquivo") {
      const dirSaida = path.resolve(raiz, cfg.saida.toLowerCase().endsWith(".pdf") ? path.dirname(cfg.saida) : cfg.saida);
      for (const cap of capitulos) {
        const tituloDoc = cap.tituloCapitulo.replace(/<[^>]+>/g, "");
        const saida = path.join(dirSaida, `${path.basename(arquivos[capitulos.indexOf(cap)]).replace(/\.(md|markdown)$/i, "")}.pdf`);
        const paginas = await gerarPdf(browser, cfg, raiz, [cap], saida, tituloDoc, tmpDir);
        gerados.push({ saida, paginas });
      }
    } else {
      const saida = path.resolve(raiz, cfg.saida);
      const paginas = await gerarPdf(browser, cfg, raiz, capitulos, saida, cfg.titulo, tmpDir);
      gerados.push({ saida, paginas });
    }
  } finally {
    await browser.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log(`Navegador: ${navegador}`);
  console.log(`Documentos: ${arquivos.length} (${arquivos.map((f) => path.relative(raiz, f)).join(", ")})`);
  for (const g of gerados) console.log(`PDF gerado: ${g.saida} (${g.paginas} páginas)`);
  if (avisos.length) {
    console.log(`\nAvisos (${avisos.length}):`);
    for (const a of avisos) console.log(`  - ${a}`);
  }
}

main().catch((e) => {
  console.error(`Erro: ${e.message}`);
  process.exit(1);
});
