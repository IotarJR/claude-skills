---
tipo: situacao
kicker: Relatório de situação · Portal do Cliente
titulo: Situação da fase 2
subtitulo: Onde cada item do módulo de faturas está, o que falta e quais decisões destravam o restante.
meta:
  Preparado para: Ana Souza — Financeiro
  Preparado por: Bruno Lima
  Análise: 18/11/2026
  Atualização: 20/11/2026
rodape: [Portal do Cliente — Situação da fase 2, "Atualizado em 20/11/2026"]
---

## Visão geral

```cards
- { rotulo: Aguardando aceite, valor: 2, unidade: de 4, destaque: true }
- { rotulo: Não iniciados, valor: 2, unidade: de 4 }
- { rotulo: Horas implementadas, valor: 56, unidade: h }
- { rotulo: Horas a executar, valor: 32, unidade: h }
```

Base: documentos do projeto e testes em homologação até 20/11/2026.

## Situação por item

| Item | Escopo | Horas | Situação | Observação |
|---|---|---:|---|---|
| F1 | Lista de faturas | 24h | {{ok:Aguardando aceite}} | — |
| F2 | Segunda via | 32h | {{ok:Aguardando aceite}} | Falta o teste automatizado do cálculo de juros |
| F3 | Notificações | 16h | {{pendente:Não iniciado}} | Texto do e-mail a aprovar pelo financeiro |
| F4 | Baixa automática | 16h | {{erro:Bloqueado}} | Arquivo de retorno do banco não recebido |
| Total | | 88h | | |

*Aguardando aceite: implementação concluída, pendente de validação do cliente.*

## Achados que merecem atenção

1. **F4 — bloqueado pelo banco.** Sem o arquivo de retorno não é possível testar a baixa; o prazo da fase 3 está em risco.

## Ordem sugerida do que resta

1. Aceite de F1 e F2.
2. Aprovação do texto do e-mail e desenvolvimento de F3.
3. F4 assim que o banco enviar o arquivo de retorno.

## Decisões e autorizações necessárias

> [!WARNING]
> **Depende do cliente:** cobrar do banco o envio do arquivo de retorno (F4) e aprovar o texto do e-mail de vencimento (F3).
