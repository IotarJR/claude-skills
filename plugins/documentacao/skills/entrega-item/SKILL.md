---
name: entrega-item
description: Gera o termo de entrega de um item ou fase (Markdown + PDF) a partir do README/status do item, com o que foi entregue frente aos critérios da especificação, decisões tomadas, pendências que não bloqueiam, como validar, dependências e um bloco de aceite com assinaturas. Use quando o usuário pedir documento de entrega, termo de aceite ou entrega técnica de um item ao cliente.
---

# Termo de entrega

O motor e o formato estão em `<SKILL_DIR>/../../motor/FORMATO.md`. Leia esse arquivo antes, em especial o componente `aceite`.
O modelo está em `<SKILL_DIR>/modelo.md`. `<MOTOR>` = `<SKILL_DIR>/../../motor`.

## Fluxo

1. **Ler o README do item** e os documentos que ele cita (status, pendências, decisões).
   Se existir uma especificação com critérios, ela é a base da tabela "O que foi entregue".
2. **Checar se o item pode ser entregue.** Se houver pendência que **bloqueia** o uso, ou critério não
   atendido sem decisão registrada, avise o usuário antes de escrever o termo e pergunte como proceder.
3. **Perguntar o que faltar:** quem assina pelo cliente e por você, e se deve haver uma seção
   "Como validar" com passos de homologação.
4. **Escrever** `entrega-<item>.md` na pasta do item, rodar `--verificar`, revisar com o usuário, gerar o PDF
   e conferir com Read. Garanta que o bloco de aceite não fique cortado entre páginas.

## Estrutura

Front matter: `tipo: entrega`, `kicker: Termo de entrega · <Projeto> · Item <ID>`, `titulo` = nome do item,
`subtitulo` = o que o item faz para o usuário final, `meta` = Preparado para, Preparado por, Entregue em,
Especificação, Estimativa.

1. `## O que foi entregue`: 1 parágrafo com o fluxo principal em negrito, seguido da tabela
   `| # | Critério da especificação | Situação |` com selos `{{ok:Feito}}`, `{{ok:Feito com ajuste}}` (com a explicação),
   `{{info:Transferido para …}}` e `{{pendente:Não feito}}` (com o motivo).
2. `## Decisões tomadas durante a entrega`: o que mudou em relação à especificação e por quê, com data.
3. `## Como validar`: opcional. Passos numerados que o cliente segue para homologar.
4. `## Melhorias que não bloqueiam o aceite`: tabela `| # | Pendência | Prioridade |`.
5. `## Dependências com outros itens`: lista.
6. `## Aceite`: bloco `aceite` com texto, as opções "Aceito sem ressalvas / Aceito com ressalvas (descrever abaixo) /
   Não aceito (descrever o motivo abaixo)" e as assinaturas do cliente e do responsável.

## Regras

- O termo registra **o que foi entregue**, não o histórico do desenvolvimento.
- Não omita critérios não atendidos nem itens transferidos: eles precisam aparecer na tabela, com o motivo.
- Pendências internas sem efeito para o cliente (refatoração, dívida técnica) não entram.
- Retire caminhos internos de arquivos e nomes de componentes de código (`ClienteSelectDialog`), a menos
  que o cliente seja técnico e peça esse detalhe.
