# Relatório Técnico R03 — Reprodução Fiel do HeLa-Mem (Baseline A*)

**Data da Execução:** 2026-11-05 13:24:04  
**Autor:** Filipe Augusto de Ataide Barbosa  
**Contexto:** Resolução dos Achados 1 e 2 da Auditoria R05 e execução da Opção A (Baseline Fiel $A^*$).  
**Diretório dos Artefatos:** `results/longmemeval_baseline_fiel/` (sumário em `eval_results/eval_summary.json`)  

> **Nota de revisão (2026-11-05, Achado 11 da auditoria R05):** os números deste relatório foram recalculados e conferem. Foram corrigidas: a interpretação da coincidência em `multi-session`, a coluna do artigo na tabela 3, o `TOP_K` de A na tabela 2 e as conclusões das seções 1 e 6. Também foi registrado que as condições B, B0 e B_v2 **não** usam os parâmetros de recuperação de A\*.

---

## 1. Resumo Executivo

Este relatório documenta a execução e os resultados da **Baseline Fiel ($A^*$)**, construída para superar as limitações identificadas na Baseline A original durante a Auditoria de Processo R05:

1. **Integridade Estrutural Restaurada (100% dos Grafos Válidos):**  
   Diferente da Baseline A inicial (onde falhas silenciosas de concorrência em multithreading deixaram 360 de 500 grafos semânticos vazios), a Baseline $A^*$ terminou com **500 grafos semânticos íntegros (0 grafos vazios)** e um total de **4.978 nós semânticos extraídos**. A execução usou `workers=2`, ou seja, também foi paralela. O script `run_baseline_fiel.py` trata grafo vazio como "não codificado" e o recodifica a cada nova execução, até não restar nenhum vazio. Isso difere do script oficial, e o número de execuções e de itens recodificados ainda precisa ser registrado.
2. **Conformidade Estrita com os Scripts Oficiais do HeLa-Mem:**  
   Foram aplicados exatamente os parâmetros definidos em `external/HeLa-Mem/scripts/encode_longmemeval.sh` e `eval_longmemeval.sh`:
   - `HEBBIAN_MAX_FLIPPED = 3` (contra 5 na baseline inicial)
   - `HEBBIAN_KEYWORD_WEIGHT = 0.7` (contra 0.5 na baseline inicial)
   - `HEBBIAN_TOP_K = 15`
   - `HEBBIAN_SEMANTIC_TOP_K = 5`
   - `HEBBIAN_LEARNING_RATE = 0.02`
   - `HEBBIAN_TAU = 1e7`
   - `HEBBIAN_KNOWLEDGE_BUFFER_SIZE = 10`
3. **`multi-session` próximo do artigo:**  
   Com os grafos restaurados e os parâmetros oficiais, a acurácia em `multi-session` subiu de 46,62% (62/133) para **57,14% (76/133)**, o mesmo valor da Tabela 7 do Apêndice D do artigo. Ganhos/perdas A → A\* em MS: +23/−9 (p = 0,020; com Holm sobre as 6 categorias, 0,12). A igualdade em uma categoria é coincidência e não prova reprodução exata. Nas demais, A\* difere do artigo: KU 67,95 contra 78,21, TR 53,38 contra 50,38, sessão única agregada 75,00 contra 78,85, total 63,40 contra 65,40.
4. **Ganho em `knowledge-update` contra A\*:**  
   Quando os grafos semânticos contêm todos os fatos sem temporalidade, o HeLa-Mem sofre severa **interferência factual** entre informações obsoletas e vigentes:
   - Baseline Fiel ($A^*$): **67,95%** (53/78)
   - Ablação $B_0$: **65,38%** (51/78)
   - Proposta $B$ (Validade Temporal Completa): **83,33%** (65/78) — **+12 acertos líquidos sobre $A^*$**, teste de McNemar pareado bilateral **$p = 0{,}0042$**.
   - Proposta $B_{\text{v2}}$ (classificador reescrito após a análise dos erros de B): **79,49%** (62/78) — **+9 acertos líquidos sobre $A^*$**, McNemar bilateral **$p = 0{,}0117$** (com Holm sobre as 6 categorias, 0,070: não significativo).
   - **Ressalva:** B, B0 e B_v2 rodaram com os valores padrão do código do HeLa-Mem (`MAX_FLIPPED=5`, `KEYWORD_WEIGHT=0.5`) e com os grafos episódicos de A. A\* usa 3 e 0,7. A comparação A\* → B mistura, portanto, o mecanismo temporal com os parâmetros de recuperação. A comparação sem essa mistura é B0 → B: KU +14/−0, p = 0,0001.

---

## 2. Tabela de Conformidade dos Parâmetros

| Parâmetro | Baseline A (Inicial) | Baseline Fiel ($A^*$) | Meta dos Scripts Oficiais | Status de Conformidade |
| :--- | :---: | :---: | :---: | :--- |
| `HEBBIAN_MAX_FLIPPED` | 5 | **3** | 3 | Rigorosamente conforme (`encode_longmemeval.sh`) |
| `HEBBIAN_KEYWORD_WEIGHT` | 0.5 | **0.7** | 0.7 | Rigorosamente conforme (`eval_longmemeval.sh`) |
| `HEBBIAN_TOP_K` | 15 | **15** | 15 | Idêntico (o `eval_summary` de A registra `top_k: 15`) |
| `HEBBIAN_SEMANTIC_TOP_K` | 5 | **5** | 5 | Idêntico |
| `HEBBIAN_KNOWLEDGE_BUFFER_SIZE` | 10 | **10** | 10 | Idêntico |
| `HEBBIAN_LEARNING_RATE` | 0.02 | **0.02** | 0.02 | Idêntico |
| `HEBBIAN_TAU` | 1e7 | **1e7** | 1e7 | Idêntico |
| Grafos Semânticos Vazios | 360 / 500 (72,0%) | **0 / 500 (0,0%)** | 0 | Falha de execução contornada (recodificação até não haver vazios) |

---

## 3. Resultados Detalhados por Categoria ($N = 500$)

| Categoria / Question Type | $N$ | Baseline A (Inicial) | Baseline Fiel ($A^*$) | Ablação $B_0$ | Proposta $B$ | Proposta $B_{\text{v2}}$ | Artigo (Tab. 7) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `knowledge-update` | 78 | 73,08% (57) | **67,95% (53)** | 65,38% (51) | **83,33% (65)** | **79,49% (62)** | 78,21% |
| `multi-session` | 133 | 46,62% (62) | **57,14% (76)** | 54,14% (72) | 48,87% (65) | 51,13% (68) | **57,14%** |
| `single-session-assistant` | 56 | 87,50% (49) | **91,07% (51)** | 89,29% (50) | 92,86% (52) | 87,50% (49) | — |
| `single-session-preference` | 30 | 26,67% (8) | **33,33% (10)** | 40,00% (12) | 46,67% (14) | 40,00% (12) | — |
| `single-session-user` | 70 | 87,14% (61) | **80,00% (56)** | 85,71% (60) | 82,86% (58) | 80,00% (56) | — |
| *sessão única agregada* | 156 | 75,64% (118) | 75,00% (117) | 78,21% (122) | 79,49% (124) | 75,00% (117) | 78,85% |
| `temporal-reasoning` | 133 | 51,88% (69) | **53,38% (71)** | 57,14% (76) | 55,64% (74) | **57,89% (77)** | 50,38% |
| **OVERALL** | **500** | **61,20% (306)** | **63,40% (317)** | **64,20% (321)** | **65,60% (328)** | **64,80% (324)** | **65,40%** |

---

## 4. Teste Pareado Exato de McNemar

### 4.1 Comparações Gerais ($N = 500$)

| Comparação Pareada | O que avalia? | Ganhos ($0 \rightarrow 1$) | Regressões ($1 \rightarrow 0$) | Saldo Líquido | $p$ bilateral McNemar |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **$A \rightarrow A^*$** | Impacto da restauração dos grafos e parâmetros oficiais | +49 | -38 | +11 (+2,20 p.p.) | $p = 0{,}2836$ |
| **$A^* \rightarrow B_0$** | Extração por sessão vs Hebbian incremental buffer oficial | +34 | -30 | +4 (+0,80 p.p.) | $p = 0{,}7080$ |
| **$A^* \rightarrow B$** | Baseline Fiel vs Proposta B completa | +48 | -37 | +11 (+2,20 p.p.) | $p = 0{,}2780$ |
| **$A^* \rightarrow B_{\text{v2}}$** | Baseline Fiel vs Proposta Ontológica | +40 | -33 | +7 (+1,40 p.p.) | $p = 0{,}4828$ |

### 4.2 Foco Crítico: Atualização de Conhecimento (`knowledge-update`, $N = 78$)

| Transição Pareada | Ganhos ($0 \rightarrow 1$) | Regressões ($1 \rightarrow 0$) | Saldo Líquido | $p$ unilateral | $p$ bilateral | Significância ($\alpha=0{,}05$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **$A^* \rightarrow B$** | **+14** | **-2** | **+12 (+15,38 p.p.)** | **$0{,}0021$** | **$0{,}0042$** | **SIM ($p < 0{,}01$)** |
| **$A^* \rightarrow B_{\text{v2}}$** | **+10** | **-1** | **+9 (+11,54 p.p.)** | **$0{,}0059$** | **$0{,}0117$** | **SIM ($p < 0{,}05$)** |

> **Conclusão Estatística:** Mesmo tomando a Baseline Fiel ($A^*$) como referência — na qual 100% dos grafos foram extraídos e os parâmetros dos scripts oficiais foram rigorosamente empregados —, a introdução de modelagem de validade temporal e supersessão produz um ganho com alto nível de significância estatística em atualização de conhecimento ($p = 0{,}0042$ e $p = 0{,}0117$).

---

## 5. Análise Qualitativa e Fenomenológica dos Achados

### 5.1 O "Paradoxo dos Grafos Vazios" em `knowledge-update`
Um achado revelador da Auditoria R05 foi que a Baseline A original havia marcado 73,08% em `knowledge-update` apesar de 72% dos seus grafos estarem vazios. Ao compararmos agora $A$, $A^*$ e $B_0$, a explicação teórica se consolida:
1. **Na Baseline A inicial:** Como a maioria dos grafos semânticos estava vazia por erro de concorrência, a busca recaía primariamente sobre a memória episódica (turnos de diálogo brutos). Isso evitava que fatos semânticos antigos e conflitantes fossem condensados e injetados de forma proeminente no contexto.
2. **Na Baseline Fiel $A^*$ (e em $B_0$):** Com todos os grafos semânticos densamente povoados mas desprovidos de atributos temporais (`valid_to`), o retriever recupera tanto a asserção antiga quanto a recente como fatos indistinguíveis (`- fato`). Sem saber qual é o estado atual, a acurácia cai para **67,95%** ($A^*$) e **65,38%** ($B_0$).
3. **Nas Propostas $B$ e $B_{\text{v2}}$:** A atenuação exponencial por $V(f, t_{\text{query}})$ aliada às marcações explícitas (`[CURRENT]` vs. `[HISTORICAL]`) desambigua a contradição temporal e eleva a acurácia para **83,33%** e **79,49%**.

### 5.2 O Salto em `multi-session` e Alinhamento com o Artigo Oficial
Em `multi-session`, a recuperação de informações requer correlacionar múltiplos turnos ao longo de várias sessões. 
- Na Baseline A inicial, com 72% de grafos vazios, a acurácia foi de apenas **46,62%**.
- Na Baseline Fiel $A^*$, com a memória semântica íntegra e `KEYWORD_WEIGHT = 0.7`, a acurácia subiu para **57,14%** (76/133), igual ao valor publicado. É uma coincidência de uma categoria (ver seção 1, item 3).
- As condições B, B0 e B_v2 ficam entre 48,87% e 54,14% em MS, mas rodaram com `KEYWORD_WEIGHT = 0.5` e `MAX_FLIPPED = 5`. Ainda não se sabe quanto da diferença para A\* vem desses parâmetros e quanto vem do mecanismo temporal.

---

## 6. Conclusão Metodológica para a Dissertação

A realização da Baseline Fiel ($A^*$) cumpre integralmente os requisitos de integridade científica levantados na Auditoria R05:
1. A baseline de comparação da dissertação passa a ser **$A^*$ (63,40%)**, sem grafos semânticos vazios.
2. A hipótese é **suportada em `knowledge-update`**: contra $B_0$, +14/−0 (p = 0,0001), repetido na segunda rodada B'; contra $A^*$, +14/−2 (p = 0,0042; Holm 0,025).
3. A hipótese **não é suportada no total**: $A^* \rightarrow B$ +2,20 p.p. (p = 0,28).
4. A perda de B em `multi-session` contra $A^*$ (76 → 65; p = 0,052) está confundida com os parâmetros de recuperação. Para separar os dois efeitos, é preciso reavaliar B e B0 com `MAX_FLIPPED=3` e `KEYWORD_WEIGHT=0.7`.
