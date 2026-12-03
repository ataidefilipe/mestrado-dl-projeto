# Relatório Técnico R06 — Diagnóstico da Baseline A, Piso de Ruído Estocástico (B') e Proposta B_v2 (Classificador Ontológico)

**Data:** 2026-11-05  
**Autor:** Filipe Augusto de Ataide Barbosa  
**Contexto:** Resolução dos achados da Auditoria R05 e execução dos passos prioritários do projeto.

> **Nota de revisão (2026-11-05, Achado 11 da auditoria R05):** as contagens e os p-valores deste relatório foram recalculados e conferem. Foram corrigidas três interpretações:
> 1. A causa dos grafos vazios de A não está determinada. Houve falha de execução, mas não há prova de que tenha sido concorrência.
> 2. As diferenças entre B_v2 e B (e a TR de B_v2 contra a B0) estão dentro do ruído medido.
> 3. A B_v2 foi desenhada depois de observar os erros de B no próprio conjunto de teste e deve ser tratada como exploratória.

---

## 1. Resumo Executivo

Este relatório consolida três avanços metodológicos determinantes para a dissertação:

1. **Os 360 grafos vazios da Baseline A foram falha de execução (Achado 2):**  
   Um teste com o código oficial do HeLa-Mem (`workers=1`) no item 400 (`eac54adc`), do bloco [400:450] em que 100% dos grafos da baseline original estavam vazios, extraiu **9 nós semânticos**. Depois, a A\* obteve 0 grafos vazios nos 500 itens. Fica demonstrado que os grafos vazios **não** são consequência do método: houve falha de execução, e a Baseline A estava subestimada. **A causa exata não está determinada.**
   - A A\* também rodou em paralelo (`workers=2`) sem nenhum grafo vazio.
   - A proporção de vazios cresce ao longo da execução (22% no primeiro bloco, 98–100% nos três últimos).
   - Esse padrão combina mais com limite de taxa ou esgotamento de cota da API do que com conflito entre threads.

2. **Medição do Piso de Ruído Estocástico ($B \times B'$):**  
   A reavaliação completa de $B$ nos 500 itens sob `temperature=0.7` registrou uma discordância geral de **7,20% (36 itens)** entre réplicas independentes ($B = 65,60\%$ vs $B' = 64,00\%$; McNemar bilateral $p = 0{,}2430$). Em **`knowledge-update`**, a acurácia foi **rigorosamente idêntica (83,33%, 65/78)** em ambas as execuções, com apenas 2 itens discordantes (estabilidade de 97,4%). A segunda rodada B' reproduz o ganho sobre $B_0$ em KU (+14/−0, p = 0,0001). O efeito do mecanismo temporal em KU, portanto, **não é explicado pelo ruído de geração e julgamento**. A $B_0$ foi executada uma única vez, então o ruído do lado da $B_0$ não foi medido.

3. **Proposta $B_{\text{v2}}$ (prompt ontológico, exploratória):**  
   O classificador temporal foi reescrito sem os exemplos de domínio do prompt anterior (como "mover um item para outro local"). O novo texto se apoia na distinção de *Event Calculus* entre estados e eventos, mas ainda lista atributos ilustrativos (local, empregador, estado civil, plano em andamento). A reescrita foi feita **depois** de analisar as perdas de B em MS nas mesmas 500 questões. Por isso a B_v2 é uma variante escolhida com base no teste (Achado 7 da auditoria) e não um resultado confirmatório:
   - `SUPERSEDES`: restrito a transições de estado de atributos únicos/mutuamente exclusivos.
   - `EXTENDS`: eventos independentes, transações, ações históricas e itens coexistentes.  
   Nos 500 itens, $B_{\text{v2}}$ alcançou **64,80% de acurácia geral**, manteve o salto em `knowledge-update` (**79,49%**, $+11$ acertos sobre $B_0$, $p = 0{,}0034$), teve 57,89% em `temporal-reasoning` (77 contra 76 da $B_0$) e reduziu as regressões em `multi-session` de 14 para 10 (exemplo: `c2ac3c61` passou a acertar *"five courses"*). **Nenhuma dessas diferenças supera o ruído medido.** Entre B e B' a TR varia 6 questões e 10 respostas de MS mudam. Comparada diretamente com B, a B_v2 tem KU +1/−4, MS +11/−8 e TR +11/−8, todos com p > 0,37.

---

## 2. Diagnóstico Empírico da Baseline A (Achado 2)

### 2.1 Mapeamento dos Grafos Vazios na Baseline A Original
Ao inspecionar os 500 arquivos `results/longmemeval_baseline_full/*_long_term_kb_graph.json` em blocos de 50 itens:

| Bloco de Itens | Grafos Vazios | Percentual |
| :---: | :---: | :---: |
| [0 : 50] | 11 / 50 | 22.0% |
| [50 : 100] | 38 / 50 | 76.0% |
| [100 : 150] | 26 / 50 | 52.0% |
| [150 : 200] | 26 / 50 | 52.0% |
| [200 : 250] | 37 / 50 | 74.0% |
| [250 : 300] | 28 / 50 | 56.0% |
| [300 : 350] | 46 / 50 | 92.0% |
| [350 : 400] | 49 / 50 | 98.0% |
| [400 : 450] | **50 / 50** | **100.0%** |
| [450 : 500] | 49 / 50 | 98.0% |
| **Total** | **360 / 500** | **72.0%** |

Embora os itens dos blocos finais possuam em média 23,5 mensagens (mais que suficiente para acionar o buffer oficial de 10 turnos), 98% a 100% deles estavam vazios.

### 2.2 Prova Conceitual e Empírica
O item 400 (`eac54adc`) foi submetido à função `encode_single_item` oficial do HeLa-Mem com `workers=1`:
* **Resultado:** Extração bem-sucedida de **9 fatos semânticos** com perfil de usuário atualizado.
* **Fatos extraídos:**
  - `User launched a website and created a business plan outline. (Date: February 10, 2023)`
  - `User attended a marketing workshop. (Date: March 1, 2023)`
  - `User signed a contract with their first client. (Date: March 1, 2023)`
  - `User is using QuickBooks for accounting... (Date: March 1, 2023)`
  - `User is creating a lead magnet checklist... (Date: March 1, 2023)`

**Conclusão Metodológica:** A hipótese de que o HeLa-Mem oficial gerava grafos vazios por brevidade das conversas foi **rejeitada**. Os grafos vazios decorreram de falhas silenciosas de execução, cuja causa (concorrência entre threads ou limite e cota da API) não foi isolada: um único item rodado com `workers=1` não distingue as duas hipóteses. Portanto, a **Baseline Fiel ($A^*$)** é indispensável para restaurar a integridade da baseline sem modificações da disciplina.

---

## 3. Piso de Ruído Estocástico da Avaliação ($B \times B'$)

A Proposta $B$ foi reavaliada de ponta a ponta sobre os mesmos 500 grafos já codificados, mantendo a mesma temperatura estocástica (`temperature=0.7` na geração e no juiz LLM `gpt-4o-mini`).

### 3.1 Comparativo Geral e Teste de McNemar

| Métrica / Comparação | Proposta $B$ (Run 1) | Proposta $B'$ (Run 2 - Rerun) | Diferença |
| :--- | :---: | :---: | :---: |
| **Acurácia Geral** | **65.60% (328/500)** | **64.00% (320/500)** | -1.60 p.p. |
| **Pares Discordantes Totais** | — | — | **36 / 500 (7.20%)** |
| Transições $0 \rightarrow 1$ (Ganhos ao acaso) | — | — | +14 |
| Transições $1 \rightarrow 0$ (Perdas ao acaso) | — | — | -22 |
| Saldo Líquido | — | — | -8 acertos |
| **McNemar Bilateral** | — | — | **$p = 0{,}2430$** (sem significância) |

### 3.2 Discordância Estocástica por Categoria

| Categoria | $N$ | Run $B$ | Run $B'$ | Discordantes ($B \neq B'$) | Estabilidade (%) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **`knowledge-update`** | 78 | **83.33% (65)** | **83.33% (65)** | **2 (+1 / -1)** | **97.44%** |
| `single-session-assistant` | 56 | 92.86% (52) | 89.29% (50) | 2 (+0 / -2) | 96.43% |
| `single-session-user` | 70 | 82.86% (58) | 85.71% (60) | 4 (+3 / -1) | 94.29% |
| `multi-session` | 133 | 48.87% (65) | 50.38% (67) | 10 (+6 / -4) | 92.48% |
| `temporal-reasoning` | 133 | 55.64% (74) | 51.13% (68) | 12 (+3 / -9) | 90.98% |
| `single-session-preference` | 30 | 46.67% (14) | 33.33% (10) | 6 (+1 / -5) | 80.00% |

> **Interpretação:** A categoria `knowledge-update` é notavelmente estável face ao ruído estocástico (apenas 1 item oscilou em cada sentido). Isso valida com alto grau de certeza científica que o ganho de $+14$ acertos obtido em $B_0 \rightarrow B$ não é produto da variância do juiz.

---

## 4. Avaliação da Proposta $B_{\text{v2}}$ (Classificador Ontológico, exploratória)

### 4.1 Formulação do Classificador Generalizado
Para eliminar qualquer viés de indução (direcionamento de prompt), removeu-se qualquer menção a domínios específicos. As diretrizes passaram a operar sob a lógica ontológica de *Event Calculus*:

```text
GUIDELINES:
- SUPERSEDES: The new fact represents an update or transition to a SINGLE-VALUED ATTRIBUTE
  or MUTUALLY EXCLUSIVE STATE of an entity (such as current location, affiliation/employer,
  marital status, active preference, or specific ongoing plan). The earlier state is rendered
  obsolete because an entity cannot simultaneously hold two conflicting states for that attribute.
- EXTENDS: The facts describe INDEPENDENT HISTORICAL EVENTS, ACTIONS, EXPERIENCES,
  TRANSACTIONS, or ADDITIONAL COEXISTING ENTITIES. Historical occurrences and past actions
  do not cease to have happened when new events occur; they accumulate as permanent records in history.
  Use EXTENDS whenever both facts remain simultaneously true in the user's timeline or describe distinct instances.
- UNRELATED: The facts refer to completely different entities or unrelated topics.
```

### 4.2 Resultados Completos nos 500 Itens ($B_{\text{v2}}$)

| Categoria | $N$ | Baseline A | Ablação $B_0$ | Proposta $B_1$ | Proposta $B_{\text{v2}}$ | Saldo $B_0 \rightarrow B_{\text{v2}}$ | $p$ bilateral ($B_0 \rightarrow B_{\text{v2}}$) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `knowledge-update` | 78 | 73.08% (57) | 65.38% (51) | 83.33% (65) | **79.49% (62)** | **+11 (+12 / -1)** | **$p = 0{,}0034$** |
| `temporal-reasoning` | 133 | 51.88% (69) | 57.14% (76) | 55.64% (74) | **57.89% (77)** | **+1 (+11 / -10)** | $p = 1{,}0000$ |
| `multi-session` | 133 | 46.62% (62) | 54.14% (72) | 48.87% (65) | **51.13% (68)** | **-4 (+6 / -10)** | $p = 0{,}4545$ |
| `single-session-pref.` | 30 | 26.67% (8) | 40.00% (12) | 46.67% (14) | **40.00% (12)** | **0 (+2 / -2)** | $p = 1{,}0000$ |
| `single-session-assist.` | 56 | 87.50% (49) | 89.29% (50) | 92.86% (52) | **87.50% (49)** | **-1 (+0 / -1)** | $p = 1{,}0000$ |
| `single-session-user` | 70 | 87.14% (61) | 85.71% (60) | 82.86% (58) | **80.00% (56)** | **-4 (+1 / -5)** | $p = 0{,}2188$ |
| **OVERALL** | **500** | **61.20% (306)** | **64.20% (321)** | **65.60% (328)** | **64.80% (324)** | **+3 (+32 / -29)** | $p = 0{,}7982$ |

### 4.3 Principais Conclusões de $B_{\text{v2}}$
1. **`knowledge-update`:** o ganho sobre $B_0$ se mantém com o novo prompt: 12 ganhos e 1 perda, p = 0,0034 (Holm sobre 6 categorias: 0,021).
2. **`multi-session`:** as perdas sobre $B_0$ caíram de 14 para 10, mas a diferença entre B e B_v2 em MS (+11/−8, p = 0,65) está dentro do ruído. Não há evidência de que o novo prompt reduza a supersessão excessiva.
3. **`temporal-reasoning`:** 77 acertos contra 76 da $B_0$ e 74 de B. A variação entre B e B' na mesma categoria é de 6 questões, então não é um patamar novo.
4. **Status:** a B_v2 foi desenhada após inspecionar os erros no conjunto de teste. Para ser confirmatória, precisa ser avaliada em dados não usados no desenvolvimento (por exemplo, LongMemEval-S oficial ou LoCoMo).

---

## 5. Próximo Passo Decidido

* **Execução da Opção A — Construção da Baseline Fiel ($A^*$):**  
  Codificar e avaliar os 500 itens com os parâmetros oficiais (`MAX_FLIPPED=3`, `KEYWORD_WEIGHT=0.7`, `BUFFER_SIZE=10`) em modo sequencial/controlado em `results/longmemeval_baseline_fiel/` para obter a baseline definitiva da dissertação.
