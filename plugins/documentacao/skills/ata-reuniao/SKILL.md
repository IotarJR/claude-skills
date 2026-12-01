---
name: ata-reuniao
description: Gera a ata de uma reunião (Markdown + PDF) a partir da transcrição (Tactiq, Teams, Meet, Zoom, .txt/.vtt/.md), com contexto, resumo por tema, decisões, ações com responsável e prazo, e pontos em aberto. Use quando o usuário pedir uma ata, um resumo formal ou os encaminhamentos de uma reunião a partir de uma transcrição.
---

# Ata de reunião

Transforma uma transcrição em uma ata objetiva, no layout editorial do plugin.
O motor e o formato estão documentados em `<SKILL_DIR>/../../motor/FORMATO.md`. Leia esse arquivo
antes de escrever o `.md`. O modelo de referência está em `<SKILL_DIR>/modelo.md`.

## Fluxo

1. **Ler a transcrição inteira.** Se ela vier com um resumo automático (como o "Detailed summary" do Tactiq),
   use-o só como pista: toda decisão, ação, número e nome precisa ser confirmado nas falas.
2. **Levantar os fatos antes de redigir:**
   - participantes: use a lista do cabeçalho da transcrição como grafia oficial;
   - data e horário: compare o cabeçalho com o nome do arquivo e com o que foi dito. Se houver conflito,
     marque com `[?…]`;
   - decisões: o que foi **acordado** (concordância explícita ou ninguém se opôs a uma proposta clara);
   - ações: quem ficou de fazer o quê, e prazo **só se foi dito**. Veja "Como identificar ações" abaixo;
   - pontos em aberto: o que foi discutido e ficou sem decisão;
   - para cada decisão e ação, anote o **minuto da fala** que a sustenta (ex.: `47:01`).
     Se a transcrição não tiver marcação de tempo, use `—`.
3. **Escrever** `ata-AAAA-MM-DD-<assunto-curto>.md` na mesma pasta da transcrição, salvo se o usuário
   indicar outra, seguindo o modelo.
4. **Verificar:** rode `node "<MOTOR>/render-doc.mjs" <ata.md> --verificar` e corrija os avisos que não forem `[?…]`.
5. **Revisão do usuário:** informe o caminho do `.md` e liste **todas as marcas `[?…]`** em uma lista curta,
   cada uma com a sua sugestão. Pergunte se pode corrigir e gerar o PDF.
6. **Gerar o PDF** depois da confirmação: aplique as respostas, remova as marcas e rode
   `node "<MOTOR>/render-doc.mjs" <ata.md> --estrito`. Abra o PDF com Read e confira o layout.
   Se o usuário pedir para gerar sem revisar, rode sem `--estrito` e avise que as marcas aparecem
   destacadas no PDF.

`<MOTOR>` = `<SKILL_DIR>/../../motor`. Na primeira execução, instale as dependências conforme o `FORMATO.md`.

## Estrutura da ata

Front matter: `tipo: ata`, `kicker: Ata de reunião · <Projeto>`, `titulo` = o assunto central (não "Ata de reunião"),
`subtitulo` = uma frase com o resultado da reunião, `meta` = Data, Horário (início · duração), Participantes,
Redigida por, Fonte.

Seções, nesta ordem. Omita uma seção só se ela realmente não tiver conteúdo.

1. `## Contexto`: 1 ou 2 parágrafos sobre por que a reunião aconteceu e o ponto de partida.
2. `## Resumo da discussão`: um `###` por tema, com 2 a 5 tópicos cada. Registre quem defendeu o quê
   quando houver posições diferentes.
3. `## Decisões`: tabela `| # | Decisão | Observação | Origem |`, com IDs D1, D2… e a coluna Origem alinhada à direita (`---:`).
4. `## Ações`: tabela `| # | Ação | Responsável | Prazo | Origem |`, com Origem alinhada à direita. Sem prazo dito,
   use `{{pendente:A definir}}`. Liste primeiro as ações explícitas e depois as inferidas.
   Se o usuário não quiser a coluna Origem no documento do cliente, remova-a só depois da revisão.
5. `## Pontos em aberto`: lista.
6. `## Próxima reunião`: só se foi marcada ou combinada.

## Como identificar ações

Uma ação só entra na ata se houver **fala que a sustente**. Classifique cada uma:

| Tipo | Exemplo de fala | Como registrar |
|---|---|---|
| **Compromisso explícito** | "vou estudar isso e amanhã te chamo" | Responsável = quem falou |
| **Pedido direto aceito** | "Bruno, dimensiona as horas para mim" (sem recusa) | Responsável = quem recebeu o pedido |
| **Decisão com dono** | "as alterações passam por mim" | Responsável = quem assumiu |
| **Inferida** | assunto discutido, mas ninguém assumiu | Responsável marcado: `[?Nome — inferido, ninguém assumiu na reunião]` |

- **Resumos automáticos** (Tactiq, Teams Copilot etc.) costumam transformar temas em ações. Toda ação vinda
  do resumo precisa de uma fala que a confirme; sem isso, ela é **inferida** e deve ser marcada.
- **Varra a transcrição inteira** atrás de verbos no futuro e no presente com sentido de compromisso ("vou",
  "vamos", "eu faço", "fica comigo", "te mando", "marco", "chamo"), principalmente nos minutos finais, onde
  costumam ficar os encaminhamentos.
- Quando o responsável for uma pessoa citada que não participou, mantenha-a como responsável e, se o nome
  for incerto, marque com `[?…]`.

## Regras de redação

- **Não invente.** Nenhuma decisão, ação, prazo, valor ou percentual que não esteja na transcrição.
- Use a terceira pessoa, o pretérito e um tom neutro: "Ana propôs…", "Ficou decidido…".
  Não reproduza falas literalmente; quando precisar de uma citação, use no máximo uma frase curta.
- **Erros de transcrição** são comuns em nomes, siglas e números. Corrija quando for óbvio (ex.: "Suframa"
  escrito "surfarma"). Quando não for (ex.: um nome parecido com o de um participante pode ser outra pessoa ou erro de transcrição),
  marque com `[?…]` e explique a dúvida dentro da marca.
- Deixe de fora conversa social, piadas, problemas de áudio e comentários pessoais sobre terceiros.
- Mantenha números concretos que importam para decisões (percentuais, prazos, quantidades), sempre
  conferidos na fala.
- Tamanho-alvo: 1 a 3 páginas. Uma reunião de 1 hora raramente precisa de mais de 6 decisões e 10 ações.
- Siglas e nomes de sistemas: use a grafia que aparece na própria transcrição ou nos documentos do projeto.
