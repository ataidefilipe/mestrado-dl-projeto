# Roteiro de narração — vídeo final (máx. 7 min)

**Alvo:** 6:46 de vídeo (fala a ≈ 145 palavras/min + 2 s de folga por cena), abaixo do limite de 7:00.
**Fio condutor:** o caso dos cartões-postais (`01493427`).
**Deck:** [`deck.html`](deck.html) — teclas e procedimento de gravação em [`README.md`](README.md). Planejamento em [`wireframes.html`](wireframes.html). Os números vêm de `data.js`, gerado por `python src/visualization/build_video_data.py`.

**Convenções**
- `[▶]` = apertar a tecla de avançar (→, espaço ou o passador). A primeira marcação de cada cena é a própria troca de cena; as seguintes revelam os elementos. Exceção: a cena 1 já está aberta quando a gravação começa.
- `[clique]` / `[arrastar]` = ação com o mouse, visível no vídeo.
- **negrito** = ênfase na voz.
- *Na tela* = o que o slide mostra naquele momento (guia para construir o HTML).

**Nomes falados × nomes na tela.** Na fala, usar sempre os nomes por extenso; as letras aparecem só na tela, pequenas, ao lado do nome.

| Na fala | Na tela | O que é |
|---|---|---|
| baseline fiel | A\* | HeLa-Mem original, sem grafos vazios, parâmetros oficiais |
| versão sem tempo | B0 | mesmos fatos da proposta, todos tratados como vigentes, sem etiqueta |
| proposta | B | janelas de validade + supersessão + pertinência + etiquetas |
| atualização de conhecimento | KU | `knowledge-update`, 78 perguntas |
| multi-sessão | MS | `multi-session`, 133 perguntas |
| raciocínio temporal | TR | `temporal-reasoning`, 133 perguntas |

**Câmera:** reservar o canto inferior direito de todos os slides (≈ 420 × 240 px numa tela de 1920 × 1080) sem conteúdo, para a sua imagem na edição.

**Se o ensaio passar de 6:50, cortar nesta ordem** (≈ 15 s cada):
1. Cena 11, segunda frase (λ e τ) — os números continuam na tela.
2. Cena 3, "a regra de Hebb" e "da ACL 2026" — ficam na tela.
3. Cena 10, última frase ("Em memórias maiores…") — vira texto no slide.
4. Cena 12, terceira limitação — vira nota no cartão.

---

## 1. Roteiro cena a cena

### Cena 1 — Gancho (0:00–0:24)
*Na tela:* título do trabalho, nome, disciplina. Abaixo, duas fichas de memória: "ago/2023 — adicionei 17 postais" e "nov/2023 — já são 25 desde que recomecei". Depois, a pergunta e a resposta "42" em vermelho.

> Olá, eu sou o Filipe, e este é o projeto final de Deep Learning.
> `[▶]` Imagine um assistente que conversa com você há meses. Em agosto, você conta que adicionou 17 cartões-postais à coleção. Em novembro, que já são 25 desde que recomeçou.
> `[▶]` Aí você pergunta: quantos postais eu adicionei? E a memória responde: **42**.

### Cena 2 — O problema (0:24–0:53)
*Na tela:* as duas fichas sobem para uma "memória" sem datas; a busca traz as duas; "17 + 25 = 42". Depois, a pergunta de pesquisa em destaque.

> `[▶]` As duas frases são parecidas com a pergunta, então a busca traz as duas.
> `[▶]` Sem saber que a segunda substituiu a primeira, o modelo soma. O problema não é achar a lembrança. É saber **qual delas ainda vale**.
> `[▶]` Daí a nossa pergunta de pesquisa: registrar explicitamente quando um fato vale, e quando foi substituído, melhora uma memória associativa em atualização de conhecimento e em raciocínio temporal?

### Cena 3 — Ponto de partida: o HeLa-Mem (0:53–1:19)
*Na tela:* esquema do HeLa-Mem (grafo de turnos + memória de fatos). Um trecho curto do código oficial, com a linha marcada, e uma nota de rodapé:
- `hebbian_knowledge_memory.py:82` — `add_memory(content=..., metadata={"type": "fact"})`, sem data da sessão (o carimbo vem de `get_timestamp()`, a hora da execução, em `hebbian_memory.py:82`);
- nota de rodapé, sem fala: `hebbian_memory.py:255` passa `current_time` (texto) no lugar de τ e `utils.py:164-165` devolve `1.0` no `except` — o decaimento original nunca atua (mantido igual em todas as condições).

> `[▶]` O ponto de partida é o HeLa-Mem, da ACL 2026: um grafo em que lembranças ativadas juntas se reforçam, a regra de Hebb, mais uma memória de fatos extraídos do diálogo.
> `[▶]` No código, cada fato é salvo com a hora em que o script rodou, não com a data da conversa, e sem nenhuma noção de validade.

### Cena 4 — Proposta, parte 1: a gravação (1:19–1:54)
*Na tela:* grafo animado com o caso dos postais. Fato "17" entra com janela [ago/23 → ∞). Fato "25" chega; aparece o filtro "similaridade ≥ 0,35"; o classificador mostra três saídas; "substitui" acende; a janela do "17" fecha em nov/23, o nó fica cinza, aresta laranja liga os dois. Ao lado, o trecho `temporal_knowledge_memory.py:326-334`.

> `[▶]` Nossa proposta muda essa memória de fatos em dois momentos.
> `[▶]` Na gravação, cada fato ganha a data da sessão e uma janela de validade, aberta enquanto nada o contradiz.
> `[▶]` Quando chega um fato novo, buscamos fatos ativos parecidos com ele,
> `[▶]` e um LLM classificador decide: não tem relação, complementa ou **substitui**.
> `[▶]` Se substitui, nada é apagado. A janela do fato antigo se fecha na data do novo, ele passa a ser histórico, e os dois ficam ligados no grafo.

### Cena 5 — Proposta, parte 2: a consulta (1:54–2:25)
*Na tela:* à esquerda, a curva da pertinência 𝒱(f, t_query) com as três regiões e um slider de t_query; a fórmula `score = 0,6·sim + 0,4·𝒱`. À direita, o prompt montado: `[CURRENT / ACTIVE]` 25 e `[HISTORICAL / SUPERSEDED]` 17 (`validity_aware_retriever.py:85-88`).

> `[▶]` Na consulta, a data da pergunta passa a chegar até a busca. Cada fato recebe uma pertinência temporal: vale 1 enquanto está vigente, 0 se ainda não existia, e decai exponencialmente depois de substituído.
> `[arrastar]` A pontuação final mistura 60% de similaridade e 40% de pertinência.
> `[▶]` E cada fato entra no prompt com uma etiqueta, atual ou histórico, com as datas.
> `[▶]` No nosso caso, o modelo agora lê: 25, atual. 17, histórico.

### Cena 6 — Como testamos (2:25–3:00)
*Na tela:* versão sem tempo → proposta, com uma única seta rotulada "muda só o mecanismo temporal"; acima, a baseline fiel em contorno tracejado, como referência externa (ela difere da família B em mais de uma coisa: extração e parâmetros de busca). Quadro lateral: 500 perguntas · GPT-4o-mini gera e julga · teste exato de McNemar, pareado.

> `[▶]` Para testar, usamos as 500 perguntas do LongMemEval que acompanham o código do HeLa-Mem, com o GPT-4o-mini gerando e julgando as respostas.
> `[▶]` A comparação central muda uma coisa só. A **versão sem tempo** usa exatamente os mesmos fatos da proposta, mas trata todos como vigentes e sem etiqueta. A **proposta** liga o mecanismo temporal. E a **baseline fiel**, o HeLa-Mem original, fica como referência externa.
> `[▶]` Como são as mesmas perguntas, comparamos acerto a acerto, com o teste exato de McNemar.

### Cena 7 — A auditoria da baseline (3:00–3:33)
*Na tela:* grade de 500 quadrados na ordem de execução; vermelho = memória de fatos vazia. Contador por bloco de 50 (22% → 100%). Depois a grade inteira fica verde: baseline fiel, 0 vazios, 4.978 fatos, 63,4%.

> `[▶]` Antes de comparar, auditamos a nossa primeira execução da baseline. Cada quadrado é uma pergunta. Em vermelho, as que ficaram com a memória de fatos vazia.
> `[▶]` Eram **360 de 500**, de 22% no início a quase 100% no fim, sem nenhum aviso: o código oficial engole as exceções.
> `[▶]` A causa, concorrência ou limite da API, não foi isolada. Então refizemos a baseline até não restar nenhum grafo vazio: 63,4% de acerto. É contra ela que comparamos.

### Cena 8 — Resultado principal (3:33–4:04)
*Na tela:* 78 quadrados de atualização de conhecimento. Transição versão sem tempo → proposta: 14 ficam verdes, nenhum vermelho. Clique num verde abre o caso dos postais (sem tempo: "42" ✗ · proposta: "25" ✓). Depois, a linha "contra a baseline fiel: +14 / −2, p = 0,004".

> `[▶]` O resultado principal está em atualização de conhecimento: 78 perguntas, uma por quadrado.
> `[▶]` Da versão sem tempo para a proposta, **14 perguntas passam a acertar, e nenhuma piora**. O acerto vai de 65 para 83%, com p menor que 0,001, mesmo corrigindo para comparações múltiplas.
> `[clique]` Um desses 14 é o nosso caso: agora a resposta é 25.
> `[▶]` Contra a baseline fiel, são 14 ganhos e 2 perdas, p de 0,004.

### Cena 9 — O quadro completo (4:04–4:38)
*Na tela:* barras por categoria (baseline fiel, versão sem tempo, proposta) e o total. Atualização destacada em verde; multi-sessão destacada em vermelho. Escrito na tela: "total: +2,2 p.p., p = 0,28".

> `[▶]` Mas o ganho não aparece no total. Nas seis categorias juntas, a proposta tem 65,6%, contra 63,4% da baseline fiel. São 2,2 pontos, com p de 0,28: **não significativo**.
> `[▶]` Em raciocínio temporal, as diferenças ficam dentro do ruído.
> `[▶]` E em multi-sessão nós perdemos: 7 ganhos e 14 perdas. Lá, o classificador confunde objetos ou eventos parecidos, que deveriam se somar, com uma troca: na nossa auditoria manual, só 1 em cada 5 substituições nessa categoria estava certa.

### Cena 10 — De onde vem o ganho (4:38–5:16)
*Na tela:* matriz 2 × 2 (pertinência liga/desliga × etiquetas liga/desliga) com o acerto em atualização em cada célula: 65 · 65 · 86 · 83. Depois, a animação das 5 vagas da busca num grafo de ~9 fatos: "17" e "25" entram nas 5 vagas com ou sem pertinência.

> `[▶]` O que, exatamente, produz o ganho? Separamos as duas peças.
> `[▶]` Só a pertinência na pontuação: 65% em atualização, igual à versão sem tempo, e o modelo continua respondendo 42.
> `[▶]` Só as etiquetas no prompt: **86%**, 16 ganhos e nenhuma perda.
> `[▶]` O motivo é o tamanho da memória. Aqui, cada pergunta tem uns nove fatos e a busca traz cinco: o antigo e o novo entram juntos de qualquer jeito. Reordenar não tira a contradição. Rotular, sim. Em memórias maiores, a pertinência deve pesar mais, mas isso não testamos.

### Cena 11 — Robustez (5:16–5:40)
*Na tela:* à esquerda, duas rodadas idênticas da proposta lado a lado (36 de 500 trocam; atualização 83,3% = 83,3%). À direita, os cinco pontos de λ e τ, com a faixa de 79–85%.

> `[▶]` Duas checagens. Rodamos a proposta de novo, sem mudar nada: 36 perguntas trocaram de resultado só pela aleatoriedade do modelo, mas o acerto em atualização ficou idêntico, 83,3%.
> `[▶]` E variamos o peso da pertinência e a velocidade do decaimento: em todas as configurações, a atualização ficou entre 79 e 85%, sempre significativa.

### Cena 12 — Limitações (5:40–6:17)
*Na tela:* três cartões que viram um a um.

> `[▶]` Três limitações. Primeiro, o arquivo que acompanha o HeLa-Mem traz só as sessões com a resposta, de uma a seis por pergunta. O LongMemEval completo tem cerca de quarenta.
> `[▶]` Segundo, um classificador mais restritivo subiu a precisão das substituições de 33 para 49%, mas não mudou a acurácia além do ruído, e foi escrito depois de vermos os erros. É exploratório.
> `[▶]` Terceiro, a proposta usa parâmetros de busca diferentes dos da baseline fiel. Isso afeta a comparação com ela, não com a versão sem tempo.

### Cena 13 — Conclusão (6:17–6:46)
*Na tela:* resposta à pergunta em duas linhas (✓ atualização de conhecimento · — total e raciocínio temporal), próximos passos, link do repositório.

> `[▶]` Respondendo à pergunta: em atualização de conhecimento, **sim**. Registrar quando um fato deixou de valer corrigiu 14 respostas sem errar nenhuma nova, de forma estável. No total e em raciocínio temporal, não demonstramos ganho.
> `[▶]` E, neste cenário, o que faz a diferença é dizer ao modelo o que é atual. Os próximos passos são o LongMemEval completo e um segundo conjunto de dados, o LoCoMo. Obrigado.

---

## 2. O que fica de fora e por quê

| Assunto | Decisão | Motivo |
|---|---|---|
| Pivô do GraphSAGE / PPI | Sai | Não é o trabalho entregue; gasta tempo e confunde |
| Funil de seleção dos artigos, survey de memória | Sai | A diretriz pede priorizar o que foi feito, não o estado da arte |
| Zep / Graphiti | Sai da fala | Pode aparecer como citação pequena no slide da proposta |
| Aprendizado hebbiano em detalhe (η, ativação espalhada) | Uma frase | Só o necessário para entender o ponto de partida |
| Tupla formal f_i = ⟨c, e, [t_start, t_end], S, w⟩ | Só na tela | Rigor visível sem ler símbolos em voz alta |
| Fórmula de 𝒱 por extenso | Só na tela | A fala descreve as três regiões; a tela mostra a fórmula |
| Correção de Holm, intervalos de confiança | Sai da fala | "Mesmo corrigindo para comparações múltiplas" basta |
| As 12 execuções de 500 itens | Sai | Excesso de condições; o vídeo usa 3 + a ablação 2×2 |
| Segunda rodada (B′) como condição própria | Vira uma frase | É uma medida de ruído, não um sistema |
| "Event Calculus", nome B_v2 | Sai da fala | Na fala: "classificador mais restritivo" |
| Número de supersessões (612 → 284) | Sai | Não muda a conclusão |
| 34 itens com datas fora de ordem | Sai da fala | Achado real, mas secundário; fica no relatório (e pode ir numa nota do cartão de limitação 1) |
| `score_only` com 61,8% no total | Sai | Convida a uma explicação que o vídeo não tem tempo de dar |
| Categorias de sessão única | Sai | Não tocam a hipótese |
| Comparação numérica com a Tabela 6 do artigo | Sai | O arquivo é a variante *oracle*; números do artigo não são diretamente comparáveis |

## 3. Frases do material antigo que não devem ser ditas

O `roteiro_defesa_apresentacao.md`, o storytelling em HTML e partes do `relatorio_final.md` usam formulações mais fortes do que os dados sustentam.

| Não dizer | Dizer |
|---|---|
| "O HeLa-Mem responde 42" | O "42" é da versão sem tempo (e da variante só com pertinência). A baseline fiel acertou esse item ("25"): o caso ilustra a interferência quando os dois fatos estão na memória, não um erro da baseline |
| "Cada comparação muda uma coisa só" | Só versão sem tempo → proposta muda uma coisa só; a baseline fiel difere em extração e parâmetros |
| "Coincidência matemática exata com o artigo" (57,14% em MS) | Não comparar com o artigo no vídeo (variante *oracle*) |
| "Condições de corrida descartaram 72% dos grafos" | "Não conseguimos isolar a causa, concorrência ou limite da API" |
| "Recorde em raciocínio temporal" (B_v2, 57,89%) | "Dentro do ruído" |
| "Mitigamos o problema de multi-sessão com a B_v2" | "A precisão subiu, mas a acurácia não mudou além do ruído" |
| "As etiquetas explicam 100% do ganho" | "Só as etiquetas já produzem o ganho; só a pertinência, não" |
| "Validação cabal / fortemente suportada" | "Em atualização de conhecimento, sim; no total, não demonstrado" |

## 4. Números citados e onde conferir

Todos conferidos nos arquivos `results/*/eval_summary.json` (comparações pareadas recalculadas a partir dos resultados por pergunta).

| Número na fala | Valor | Fonte |
|---|---|---|
| Postais: sem tempo "42", proposta "25", só pertinência "42" | item `01493427` | `eval_results_b0`, `eval_results`, `eval_results_score_only` |
| Grafos vazios na primeira execução | 360/500; 22% no 1º bloco, 98–100% nos três últimos | R06 §2.1 |
| Baseline fiel | 63,4% (317/500), 0 vazios, 4.978 fatos | `longmemeval_baseline_fiel`, R03 |
| Atualização: sem tempo → proposta | 51 → 65 de 78 (65,4% → 83,3%), +14/−0, p = 0,0001 (Holm 0,0015) | `eval_results_b0` × `eval_results` |
| Atualização: baseline fiel → proposta | 53 → 65, +14/−2, p = 0,0042 | `longmemeval_baseline_fiel` × `eval_results` |
| Total: baseline fiel → proposta | 63,4% → 65,6%, +48/−37, p = 0,28 | idem |
| Multi-sessão: sem tempo → proposta | +7/−14 | `eval_results_b0` × `eval_results` |
| Só pertinência (atualização) | 65,4%, +3/−3, p = 1,0 | `eval_results_score_only` |
| Só etiquetas (atualização) | 85,9%, +16/−0, p < 0,0001 | `eval_results_tags_only` |
| Segunda rodada da proposta | 36 discordantes (+14/−22); atualização 83,3% nas duas (+1/−1) | `eval_results_b_rerun` |
| λ e τ | atualização 79,5%–84,6% nas 5 configurações | R09 |
| Precisão das substituições | 33,3% → 48,9% (n = 45 por sistema) | R07 |
| Precisão em multi-sessão (proposta) | 3/15 = 20% ("1 em cada 5") | R07, tabela por categoria |
| Fatos por grafo / vagas da busca | ≈ 9,18 / top-5 | R08 |
| Pontuação | 0,6 · similaridade + 0,4 · 𝒱 | `temporal_knowledge_memory.py:433` |
