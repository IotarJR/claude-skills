---
name: proposta-comercial
description: Gera uma proposta comercial de desenvolvimento (Markdown + PDF) a partir de especificação, ata de reunião ou notas, com objetivo, investimento em horas e/ou valores, escopo itemizado, frentes complementares, fases independentes, fora do escopo, pontos em aberto e próximos passos. Use quando o usuário pedir uma proposta, um orçamento de projeto ou uma estimativa para enviar ao cliente.
---

# Proposta comercial

O motor e o formato estão em `<SKILL_DIR>/../../motor/FORMATO.md`. Leia esse arquivo antes de escrever.
O modelo de referência está em `<SKILL_DIR>/modelo.md`. `<MOTOR>` = `<SKILL_DIR>/../../motor`.

## Fluxo

1. **Ler as fontes** indicadas pelo usuário (spec, ata, notas, propostas anteriores). Procure no projeto
   uma proposta anterior para manter a mesma linguagem e granularidade.
2. **Perguntar de uma vez só o que faltar**, sem repetir o que já está nas fontes:
   - para quem é (nome e área) e quem assina;
   - se a proposta mostra **valores em R$** (taxa por hora, ou preço fechado por item) ou **só horas**;
   - condições comerciais, se houver: forma de pagamento, validade da proposta, impostos inclusos ou não.
3. **Estimativas:** use as horas que estiverem nas fontes. Se não houver estimativa, proponha uma, mas marque
   cada número sugerido com `[?…]`, ex.: `[?24h (3 dias)]`. **Nunca apresente como firme uma estimativa
   que o usuário não validou.**
4. **Escrever** `proposta-<projeto>.md` na pasta indicada (padrão: junto das fontes), seguindo o modelo.
5. **Conferir a matemática:** rode `node "<MOTOR>/render-doc.mjs" <arquivo> --verificar`. O motor confere
   subtotais, totais e a conversão horas → dias. Não faça contas de cabeça; se precisar calcular
   valores (horas × taxa), use um script (node/python) e só então escreva os números.
6. **Revisão:** liste as marcas `[?…]` para o usuário confirmar, junto com os totais finais.
   Depois da confirmação, gere com `--estrito` e confira o PDF com Read.

## Estrutura

Front matter: `tipo: proposta`, `kicker: Proposta comercial · <Natureza>`, `titulo` = nome do projeto,
`subtitulo` = o que será construído, em uma frase, `meta` = Preparado para, Preparado por, Data, Base
(de onde vem a demanda), e opcionalmente Validade. `rodape: [<Projeto> — Proposta Comercial, "Base: …"]`.

Seções. Use as que se aplicam, nesta ordem:

1. `## Objetivo do desenvolvimento`: o problema de hoje (1 parágrafo) e o que a proposta resolve
   (1 parágrafo), dizendo também o que fica fora desta fase.
2. `## Investimento`: bloco `cards` com o total e cada frente orçada à parte (o principal com `destaque: true`),
   seguido de 1 parágrafo explicando o que as horas incluem.
3. `## Escopo …`: tabela `| ID | Item | O que entrega | Horas |`, com a coluna de horas alinhada à direita
   no formato `20h (2,5 dias)` e uma linha final `Subtotal — …`. Use `{{Provisório}}` em item com
   estimativa provisória.
4. `## Frentes complementares`: levantamento, testes/QA e homologação, na mesma tabela, com `Subtotal`
   e a linha `Total — …` do pacote.
5. `## Fases independentes`: `cards` descritivos (etiqueta, título, valor, texto, nota), se houver.
6. `## Condições comerciais`: só se o usuário der valores. Tabela de valores em `R$`, alinhada à direita,
   com `Total`; forma de pagamento; validade; impostos.
7. `## Fora do escopo`: lista no formato `**Item** — motivo`.
8. `## Pontos em aberto que afetam a estimativa`: lista no formato `**ID** — o que falta saber e o impacto`.
9. `## Próximos passos`: lista numerada.

## Regras

- Escreva para quem decide e não é técnico: diga o que cada item **entrega**, e não como será implementado.
- Cada item da tabela deve ter de 1 a 2 frases. Detalhes técnicos ficam na spec, não na proposta.
- O que foi **excluído** precisa estar explícito na seção "Fora do escopo", para alinhar expectativas.
- Horas por dia: padrão 8. Se o usuário usar outro valor, ajuste `horasPorDia` no front matter.
- Não invente decisões que "justifiquem" o escopo. Se uma exclusão vier de uma reunião, cite a reunião e a data.
