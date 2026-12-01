---
tipo: entrega
kicker: Termo de entrega · Portal do Cliente · Item F2
titulo: Segunda via de boleto
subtitulo: O cliente gera o boleto atualizado de uma fatura vencida pelo próprio portal, sem abrir chamado.
meta:
  Preparado para: Ana Souza — Financeiro
  Preparado por: Bruno Lima
  Entregue em: 18/11/2026
  Especificação: FAT-02
  Estimativa: 32h
rodape: [Portal do Cliente — Termo de entrega F2, "Especificação FAT-02"]
---

## O que foi entregue

O fluxo principal está pronto: **selecionar a fatura, gerar o boleto atualizado com juros e multa, baixar o PDF ou copiar a linha digitável**.

| # | Critério da especificação | Situação |
|---|---|---|
| 1 | Gerar boleto de fatura vencida com valor atualizado | {{ok:Feito}} |
| 2 | Baixar PDF e copiar linha digitável | {{ok:Feito}} |
| 3 | Enviar o boleto por e-mail | {{info:Transferido para F3}} |
| 4 | Bloquear faturas em negociação | {{ok:Feito com ajuste}} usa o status já existente no ERP |

## Decisões tomadas durante a entrega

- **Status de negociação** (12/11/2026): em vez de um campo novo, o portal usa o status "Em acordo" que o ERP já tem.

## Como validar

1. Entrar no portal com um cliente de teste que tenha fatura vencida.
2. Abrir "Faturas", escolher a fatura e clicar em "Segunda via".
3. Conferir o valor atualizado com o cálculo do financeiro.

## Melhorias que não bloqueiam o aceite

| # | Pendência | Prioridade |
|---|---|---|
| 1 | Testes automatizados do cálculo de juros | Média |

## Dependências com outros itens

- **F3:** o envio do boleto por e-mail entra com as notificações.

## Aceite

```aceite
titulo: Termo de aceite
texto: Declaro que recebi o item F2 — Segunda via de boleto, conforme descrito neste termo, e que as melhorias listadas acima não impedem o seu uso.
opcoes: [Aceito sem ressalvas, Aceito com ressalvas (descrever abaixo), Não aceito (descrever o motivo abaixo)]
assinaturas:
  - { nome: Ana Souza, papel: Financeiro — cliente }
  - { nome: Bruno Lima, papel: Desenvolvimento }
```
