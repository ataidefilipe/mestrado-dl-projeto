# Vídeo final — deck e gravação

| Arquivo | O que é |
|---|---|
| `deck.html` + `deck.js` | Deck da gravação: 13 cenas em 1920 × 1080, reveladas passo a passo. |
| `data.js` | Todos os números do deck. Gerado por `python src/visualization/build_video_data.py` a partir de `results/` e do conjunto de dados; não editar à mão. |
| `roteiro_narracao.md` | O que falar e quando avançar (`[▶]`, `[arrastar]`, `[clique]`). |
| `wireframes.html` | Quadros de planejamento (referência; não entram no vídeo). |

## Abrir

Pelo servidor local (o mesmo do `.claude/launch.json`):

```powershell
python -m http.server 8765 --bind 127.0.0.1 --directory docs/video
```

e abrir `http://localhost:8765/deck.html` no Chrome ou no Edge. Abrir o `deck.html` direto do disco também funciona.

O endereço guarda a posição: `deck.html#8.2` abre a cena 8 no passo 2 (útil para regravar um trecho).

## Teclas

| Tecla | Ação |
|---|---|
| → · espaço · PageDown · Enter | avança um passo; depois do último, vai para a próxima cena |
| ← · PageUp · Backspace | volta um passo |
| Home / End | primeira / última cena |
| F | tela cheia |
| E | painel de ensaio: cena, passo, cronômetro e janela-alvo da cena (fica vermelho se atrasar) |
| R | zera o cronômetro (ele começa no primeiro avanço) |
| K | mostra a área reservada para a câmera (canto inferior direito) |
| C | destaca o cursor com um anel (útil nas cenas 5 e 8) |

Um passador de slides comum (que envia → / ←) funciona.

## Interações

- **Cena 5:** arraste o controle de data. Ele começa em 15 out 2023 e encaixa na marca "pergunta" (20 dez 2023), onde o #0 vale 0,72 e o #5 vale 1,00. A fórmula do score aparece no primeiro arrasto (ou no passo seguinte, se não arrastar).
- **Cena 8:** clique no quadrado com contorno (o caso dos postais) para abrir o cartão do caso. A seta → faz o mesmo.

## Gravação

1. **Ensaio:** ligue E (e K para conferir a câmera) e leia o roteiro. O cronômetro começa no primeiro avanço; R zera.
2. **Antes de gravar:** desligue E e K (os dois aparecem na gravação), recarregue em `deck.html#1.0` e aperte F.
3. Grave a tela em 1920 × 1080 (OBS ou Win + Alt + R) junto com a voz; a câmera vai para o canto inferior direito na edição.
4. Errou um trecho: ← volta um passo, ou abra `deck.html#N.k` e regrave só aquela cena.

Se os resultados mudarem, rode de novo `python src/visualization/build_video_data.py` e recarregue o deck: os números da tela se atualizam sozinhos.
