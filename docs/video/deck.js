/*
 * Deck do vídeo final. Todos os números vêm de data.js
 * (gerado por src/visualization/build_video_data.py).
 *
 * Teclas: → / espaço / PageDown avançam · ← / PageUp voltam · Home / End
 *         F tela cheia · E painel de ensaio · R zera o cronômetro
 *         K mostra a área da câmera · C destaca o cursor
 */
(() => {
const D = window.VIDEO_DATA;
const CASE = D.case;
const SECTIONS = ["Problema", "Proposta", "Método", "Resultados", "Fechamento"];

// ---------- utilidades ----------
const P = (x, y, w, h) => `left:${x}px;top:${y}px;` + (w != null ? `width:${w}px;` : "") + (h != null ? `height:${h}px;` : "");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const num = (v, d = 1) => v.toFixed(d).replace(".", ",");
const node = id => CASE.nodes.find(n => n.id === String(id));
const short = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
const accOf = (cond, type) => { const a = D.accuracy[cond]; const o = type ? a.per_type[type] : a.overall; return { c: o.correct, n: o.n, pct: 100 * o.correct / o.n }; };
const ssAgg = cond => { let c = 0, n = 0; for (const [t, o] of Object.entries(D.accuracy[cond].per_type)) if (t.startsWith("single-session")) { c += o.correct; n += o.n; } return { c, n, pct: 100 * c / n }; };
const pair = (a, b, t) => D.pairs.find(p => p.from === a && p.to === b && p.type === (t || "overall"));
const fmtP = p => p < 0.001 ? "p < 0,001" : "p = " + num(p, p < 0.01 ? 3 : 2);
const pairTxt = (a, b, t) => { const p = pair(a, b, t); return `+${p.gains} / −${p.losses} · ${fmtP(p.p)}`; };
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const parseD = s => { const m = /(\d{4})\/(\d{2})\/(\d{2})/.exec(s || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; };
const dateBR = (ms, year = true) => { const d = new Date(ms); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}` + (year ? ` ${d.getUTCFullYear()}` : ""); };
const DAY = 864e5;
const code = (file, lines) => `<span class="file">${esc(file)}</span>` +
  lines.map(([n, t, note, cls]) => `<span class="ln ${cls || ""}"><span class="n">${n}</span>${esc(t)}${note ? `<span class="ann">← ${note}</span>` : ""}</span>`).join("");
const step = (k, d, anim) => `data-step="${k}"` + (d ? ` style="--d:${d}s"` : "") + (anim ? ` data-anim="${anim}"` : "");
// junta um style de posição com data-step (o style de --d vai junto)
const S = (k, pos, d = 0, anim, extra = "") => `data-step="${k}"${anim ? ` data-anim="${anim}"` : ""} style="${pos}--d:${d}s;${extra}"`;

const T0 = parseD(node(0).valid_from), T5 = parseD(node(5).valid_from), TQ = parseD(CASE.question_date);
const TAU = D.params.tau_days, LAMBDA = D.params.lambda;
const FACTS_ASTAR = "4.978"; // R03: fatos semânticos da baseline fiel (grafos de A* não estão em results/)

// ---------- estilos específicos das cenas (dependem de .kN = passo atingido) ----------
const CSS = `
  /* cena 2 */
  .s2 .fact { padding: 8px 0; border-bottom: 1px solid var(--rule); font-size: 19px; color: var(--muted); transition: background .5s, color .5s; }
  .s2 .fact.hot { color: var(--ink); font-weight: 700; }
  .s2.k0 .fact.hot { background: var(--hl); }
  /* cena 4 */
  .s4 .open0, .s4 .closed0, .s4 .cand { transition: opacity .7s ease; }
  .s4 .closed0 { opacity: 0; }
  .s4.k4 .open0 { opacity: 0; } .s4.k4 .closed0 { opacity: 1; } .s4.k4 .cand { opacity: .2; }
  .s4 .sup-fill { opacity: 0; transition: opacity .5s ease .7s; } .s4.k3 .sup-fill { opacity: 1; }
  .s4 .edge { stroke-dasharray: 260; stroke-dashoffset: 260; transition: stroke-dashoffset 1s ease .3s; } .s4.k4 .edge { stroke-dashoffset: 0; }
  .s4.k4 .ln.hl4 { background: var(--hl); }
  /* cena 5 */
  .s5 .score { opacity: 0; transition: opacity .6s; } .s5.dragged .score, .s5.k1 .score { opacity: 1; }
  .s5 .handle { cursor: grab; } .s5 .track { cursor: pointer; }
  /* cena 7 */
  .s7 .cell { fill: #d6dbe1; transition: fill .45s ease; transition-delay: var(--bd, 0s); }
  .s7.k1 .cell.empty { fill: var(--red); }
  .s7.k2 .cell, .s7.k2 .cell.empty { fill: var(--green); transition-delay: calc(var(--bd, 0s) * .6); }
  .s7 .pctl { opacity: 0; transition: opacity .4s; transition-delay: var(--bd, 0s); } .s7.k1 .pctl { opacity: 1; } .s7.k2 .pctl { opacity: 0; }
  /* cena 8 */
  .s8 .sq { fill: #e4e7eb; transition: fill .5s ease; transition-delay: var(--sd, 0s); }
  .s8.k1 .sq.c0 { fill: var(--green); } .s8.k1 .sq.c1 { fill: #cfe3d7; } .s8.k1 .sq.c2 { fill: #fff; } .s8.k1 .sq.c3 { fill: var(--red); }
  .s8 .case-ring { opacity: 0; } .s8.k1 .case-ring { opacity: 1; animation: pulse 1.6s ease-in-out infinite; }
  .s8.k2 .case-ring { animation: none; }
  .s8 .case-hit { cursor: pointer; }
  @keyframes pulse { 0%,100% { stroke-opacity: 1; } 50% { stroke-opacity: .25; } }
  /* cena 9 */
  .s9 .grp { opacity: .28; transition: opacity .6s; }
  .s9 .grp.ctx { opacity: .5; }
  .s9.k0 .g-total, .s9.k1 .g-tr, .s9.k2 .g-ms { opacity: 1; }
  .s9 .bar { transform: scaleX(0); transform-origin: left center; transition: transform .9s ease; transition-delay: var(--bd, 0s); }
  .s9.active .bar { transform: none; }
  /* cena 10 */
  .s10 .slot { border: 2px dashed var(--rule); border-radius: 10px; }
`;

// ---------- moldura ----------
function chrome(sc) {
  const foot = SECTIONS.map(s => s === sc.section ? `<b>${s}</b>` : `<span>${s}</span>`).join("");
  return (sc.title ? `<div class="sec">${sc.section}</div><div class="ttl">${sc.title}</div>` : "") +
    `<div class="foot">${foot}<span class="s">${sc.source || ""}</span></div>`;
}
const phase = on => `<div class="phase"><span class="${on === 1 ? "on" : ""}">1 · Gravação</span><span class="${on === 2 ? "on" : ""}">2 · Consulta</span></div>`;

const SCENES = [];

// ============ 1 — Gancho ============
SCENES.push({ section: "Problema", time: [0, 24], steps: 2, source: `item ${CASE.id} · LongMemEval`,
  html: () => `
    <div class="serif" style="${P(96, 120, 1600)}font:600 64px/1.12 var(--serif)">Validade temporal e supersessão de fatos<br>em memória associativa hebbiana<br>para agentes baseados em LLM</div>
    <div style="${P(96, 368, 1400)}font-size:25px;color:var(--muted)">Filipe Barbosa · Deep Learning — Mestrado CIn/UFPE · Prof. Cleber Zanchettin · 2026</div>
    <div style="${P(96, 428, 1284, 2)}background:var(--rule)"></div>
    <div class="card" ${S(1, P(96, 470, 610, 190))}>
      <div class="lbl">fato da sessão de ${dateBR(T0)}</div>
      <div style="font-size:30px;margin-top:10px">Adicionou <b>17</b> postais novos à coleção.</div>
      <span class="en">“${esc(node(0).text)}”</span></div>
    <div class="card" ${S(1, P(736, 470, 644, 190), .45)}>
      <div class="lbl">fato da sessão de ${dateBR(T5)}</div>
      <div style="font-size:30px;margin-top:10px">Adicionou <b>25</b> postais novos desde que recomeçou.</div>
      <span class="en">“${esc(short(node(5).text, 80))}”</span></div>
    <div class="card" ${S(2, P(96, 700, 900, 170), 0, null, "border-style:dashed")}>
      <div class="lbl">pergunta · ${dateBR(TQ)}</div>
      <div style="font-size:30px;margin-top:10px">Quantos postais novos adicionei desde que voltei a colecionar?</div>
      <span class="en">“${esc(CASE.question)}”</span></div>
    <div ${S(2, P(1040, 672, 340), .9, "scale", "text-align:center")}>
      <div style="font:700 160px/1 var(--serif);color:var(--red)">42</div>
      <div style="font-size:19px;color:var(--muted);margin-top:8px">resposta da memória sem validade<br>gabarito: <b>${esc(CASE.ground_truth)}</b></div></div>`});

// ============ 2 — Problema ============
SCENES.push({ section: "Problema", time: [24, 53], steps: 2, title: "Achar a lembrança não basta: é preciso saber qual ainda vale",
  source: `grafo semântico real do item ${CASE.id}, visto sem datas (versão sem tempo)`,
  html: () => {
    const facts = CASE.nodes.map(n => `<div class="fact ${n.id === "0" || n.id === "5" ? "hot" : ""}">− ${esc(short(n.text, 60))}</div>`).join("");
    return `
    <div class="card" ${S(0, P(96, 215, 700, 580), 0, null, "padding:20px 26px")}>
      <div class="lbl" style="margin-bottom:6px">memória de fatos · ${CASE.nodes.length} fatos · sem validade</div>${facts}</div>
    <svg ${S(0, P(806, 440, 110, 80), .5, "left")} viewBox="0 0 110 80"><path d="M6 40 H92" stroke="var(--ink)" stroke-width="4"/><path d="M90 26 L108 40 L90 54 Z" fill="var(--ink)"/></svg>
    <div ${S(0, P(796, 382, 130), .5, "fade", "text-align:center;font-size:17px;color:var(--muted)")}>busca por<br>similaridade</div>
    <div class="card" ${S(1, P(930, 260, 890, 430))}>
      <div class="lbl">contexto enviado ao LLM</div>
      <div style="font:21px/1.65 var(--mono);margin-top:14px">− ${esc(node(0).text)}<br>− ${esc(short(node(5).text, 62))}<br><span style="color:var(--gray)">− … (mais 3 fatos)</span></div>
      <div data-step="1" data-anim="scale" style="--d:.7s;margin-top:44px;font:700 88px/1 var(--serif);color:var(--red)">17 + 25 = 42</div></div>
    <div ${S(2, P(96, 830, 1284, 150), 0, null, "background:#fff;border-left:8px solid var(--ink);padding:22px 30px;font:italic 31px/1.35 var(--serif)")}>
      Registrar explicitamente quando um fato vale — e quando foi substituído — melhora uma memória associativa em atualização de conhecimento e raciocínio temporal?</div>`;
  }});

// ============ 3 — HeLa-Mem ============
SCENES.push({ section: "Problema", time: [53, 79], steps: 1, title: "Ponto de partida: HeLa-Mem (ACL 2026)",
  source: "external/HeLa-Mem, commit 68f19b3",
  html: () => {
    const pts = [[60,70],[180,45],[300,100],[420,55],[540,115],[650,60],[120,185],[260,200],[400,180],[560,205]];
    const edges = [[0,1,10],[1,2,3],[2,3,7],[3,4,2],[4,5,8],[0,6,4],[6,7,2],[2,7,9],[8,3,3],[8,9,6]];
    return `
    <div class="card" ${S(0, P(96, 220, 760, 620))}>
      <div class="lbl">memória episódica — grafo hebbiano</div>
      <svg width="700" height="250" viewBox="0 0 700 250" style="margin-top:8px">
        ${edges.map(([a, b, w]) => `<line x1="${pts[a][0]}" y1="${pts[a][1]}" x2="${pts[b][0]}" y2="${pts[b][1]}" stroke="var(--blue)" stroke-width="${w}" stroke-linecap="round" opacity=".85"/>`).join("")}
        ${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="18" fill="#fff" stroke="var(--blue)" stroke-width="3"/>`).join("")}
      </svg>
      <div class="note" style="margin-top:2px">nós = turnos de diálogo · arestas mais grossas = lembranças ativadas juntas (regra de Hebb)</div>
      <div class="lbl" style="margin-top:26px">memória semântica — fatos extraídos pelo LLM</div>
      <div style="font:20px/1.6 var(--mono);margin-top:8px;color:var(--muted)">{"content": "User mentioned adding 17 new…",<br>&nbsp;"metadata": {"type": "fact"},<br>&nbsp;"timestamp": <span style="background:var(--hl);color:var(--ink)">&lt;hora da execução&gt;</span>}</div>
    </div>
    <div class="code" ${S(1, P(900, 220, 920, 140))}>${code("hela_mem/encode_longmemeval.py", [[115, "knowledge_memory.add_knowledge(fact)", "só o texto do fato", "hl"]])}</div>
    <div class="code" ${S(1, P(900, 382, 920, 222), .3)}>${code("hela_mem/hebbian_knowledge_memory.py", [[82, "self.knowledge_graph.add_memory("], [83, "    content=knowledge_text,"], [84, "    role=\"system\","], [85, "    metadata={\"type\": \"fact\"})", "sem validade", "hl"]])}</div>
    <div class="code" ${S(1, P(900, 626, 920, 150), .6)}>${code("hela_mem/hebbian_memory.py", [[81, "if timestamp is None:"], [82, "    timestamp = get_timestamp()", "hora da execução, não da conversa", "hl"]])}</div>
    <div class="note" ${S(1, P(96, 885, 1284), 1, "fade", "font-size:17px")}>Nota: em <code>hebbian_memory.py:255</code>, <code>compute_time_decay</code> recebe <code>current_time</code> no lugar de τ e <code>utils.py:164-165</code> devolve 1.0 no <code>except</code>: o decaimento original nunca atua (igual em todas as condições).</div>`;
  }});

// ============ 4 — Gravação ============
SCENES.push({ section: "Proposta", time: [79, 114], steps: 4, title: "Na gravação, cada fato ganha uma janela de validade",
  source: `src/modeling/temporal_knowledge_memory.py · grafo real do item ${CASE.id}`,
  html: () => {
    const t0 = Date.UTC(2023, 7, 1), t1 = Date.UTC(2024, 0, 20), X = ms => 40 + (ms - t0) / (t1 - t0) * 1000;
    const a = X(T0), b = X(T5), end = 1050;
    const arrow = (x, y, c) => `<path d="M${x - 2} ${y - 12} L${x + 14} ${y} L${x - 2} ${y + 12} Z" fill="${c}"/>`;
    return `
    ${phase(1)}
    <div ${S(1, P(96, 205, 1300), 0, "fade", "font:28px var(--serif);color:var(--muted)")}>f<sub>i</sub> = ⟨ texto, embedding, [t<sub>start</sub>, t<sub>end</sub>], status, arestas ⟩</div>
    <svg style="${P(96, 290, 1100, 540)}" viewBox="0 0 1100 540">
      <g ${step(0)}>
        <line x1="40" y1="480" x2="1070" y2="480" stroke="var(--ink)" stroke-width="2"/>${arrow(1070, 480, "var(--ink)")}
        <text x="1040" y="520" text-anchor="end" font-size="18" fill="var(--muted)">tempo</text>
      </g>
      <g ${step(1)}>
        <line x1="${a}" y1="472" x2="${a}" y2="488" stroke="var(--ink)" stroke-width="2"/>
        <text x="${a}" y="516" text-anchor="middle" font-size="20" fill="var(--muted)">${dateBR(T0)}</text>
        <g class="open0">
          <rect x="${a}" y="70" width="${end - a}" height="44" rx="7" fill="var(--green-soft)" stroke="var(--green)" stroke-width="3"/>${arrow(end + 6, 92, "var(--green)")}
          <text x="${a + 16}" y="99" font-size="21" fill="var(--ink)">#0 · “17 postais novos” · <tspan font-weight="700" fill="var(--green)">CURRENT</tspan> [${dateBR(T0, false)} → ∞)</text>
        </g>
        <g class="closed0">
          <rect x="${a}" y="70" width="${b - a}" height="44" rx="7" fill="var(--gray-soft)" stroke="var(--gray)" stroke-width="3"/>
          <line x1="${b}" y1="62" x2="${b}" y2="122" stroke="var(--gray)" stroke-width="6"/>
          <text x="${a + 16}" y="99" font-size="21" fill="var(--ink)">#0 · “17 postais novos” · <tspan font-weight="700" fill="var(--gray)">HISTORICAL</tspan> [${dateBR(T0, false)} → ${dateBR(T5, false)}]</text>
        </g>
      </g>
      <g ${step(2)}>
        <g class="cand"><rect x="${a - 10}" y="58" width="${b - a + 20}" height="68" rx="12" fill="none" stroke="var(--orange)" stroke-width="2.5" stroke-dasharray="9 7"/>
          <text x="${a}" y="44" font-size="19" fill="var(--orange)">candidato ativo · similaridade ≥ ${num(D.params.supersede_threshold, 2)}</text></g>
        <line x1="${b}" y1="472" x2="${b}" y2="488" stroke="var(--ink)" stroke-width="2"/>
        <text x="${b}" y="516" text-anchor="middle" font-size="20" fill="var(--muted)">${dateBR(T5)}</text>
        <rect x="${b}" y="236" width="${end - b}" height="44" rx="7" fill="var(--green-soft)" stroke="var(--green)" stroke-width="3"/>${arrow(end + 6, 258, "var(--green)")}
        <text x="${end}" y="312" text-anchor="end" font-size="21" fill="var(--ink)">#5 · “25 postais novos” · <tspan font-weight="700" fill="var(--green)">CURRENT</tspan> [${dateBR(T5, false)} → ∞)</text>
      </g>
      <g ${step(3)}>
        <text x="60" y="372" font-size="18" fill="var(--muted)" letter-spacing="2">CLASSIFICADOR (LLM)</text>
        <rect x="60" y="388" width="200" height="52" rx="26" fill="#fff" stroke="var(--rule)" stroke-width="2"/><text x="160" y="421" text-anchor="middle" font-size="20" fill="var(--muted)">UNRELATED</text>
        <rect x="280" y="388" width="170" height="52" rx="26" fill="#fff" stroke="var(--rule)" stroke-width="2"/><text x="365" y="421" text-anchor="middle" font-size="20" fill="var(--muted)">EXTENDS</text>
        <rect x="470" y="388" width="210" height="52" rx="26" fill="#fff" stroke="var(--orange)" stroke-width="2"/>
        <g class="sup-fill"><rect x="470" y="388" width="210" height="52" rx="26" fill="var(--orange)"/></g>
        <text x="575" y="421" text-anchor="middle" font-size="20" font-weight="700" fill="var(--ink)" class="sup-txt">SUPERSEDES</text>
        <g class="sup-fill"><text x="575" y="421" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">SUPERSEDES</text></g>
      </g>
      <g ${step(4)}>
        <path class="edge" d="M ${b} 116 C ${b - 80} 160, ${b - 80} 200, ${b} 234" fill="none" stroke="var(--orange)" stroke-width="5"/>
        <text x="${b - 92}" y="182" text-anchor="end" font-size="20" fill="var(--orange)" font-weight="700">SUPERSEDES · w = ${num(D.params.supersede_edge_weight, 1)}</text>
      </g>
    </svg>
    <div class="code" ${S(3, P(1230, 300, 590, 452), .4, null, "font-size:18.5px")}>${code("temporal_knowledge_memory.py", [
      [326, 'if relation == "SUPERSEDES":'], [327, "    # Close earlier fact validity"],
      [328, '    cand["valid_to"] = ts', null, "hl4"], [329, '    cand["status"] = "superseded"', null, "hl4"],
      [330, '    cand["superseded_by"] = new_id'], [331, "    superseded_ids.append(cand_id)"], [332, ""],
      [333, "    # Connect in knowledge graph"], [334, "    graph.add_edge(cand_id, new_id,", null, "hl4"], ["", "        weight=0.8, bidirectional=True)", null, "hl4"]])}</div>
    <div class="note" ${S(4, P(96, 880, 1284), 1, "fade", "font-size:17px")}>No grafo real deste caso (${CASE.nodes.length} fatos), o #4 (“lista de 17 postais”) também foi substituído pelo #5. Código abreviado na tela: <code>cand</code> = <code>cand_node["metadata"]</code>.</div>`;
  }});

// ============ 5 — Consulta (slider interativo) ============
const S5 = { t0: Date.UTC(2023, 4, 15), t1: Date.UTC(2024, 2, 15), W: 680, x0: 70 };
S5.X = ms => S5.x0 + (ms - S5.t0) / (S5.t1 - S5.t0) * S5.W;
S5.T = x => S5.t0 + (x - S5.x0) / S5.W * (S5.t1 - S5.t0);
S5.Y = v => 330 - v * 255;
const V0 = t => t < T0 ? 0 : t <= T5 ? 1 : Math.exp(-(t - T5) / DAY / TAU);
const V5 = t => t < T5 ? 0 : 1;
SCENES.push({ section: "Proposta", time: [114, 145], steps: 2, title: "Na consulta, pertinência temporal e etiquetas no prompt",
  source: "temporal_knowledge_memory.py:368-400, 433 · validity_aware_retriever.py:85-90",
  html: () => {
    const { X, Y } = S5;
    let p0 = `M ${X(S5.t0)} ${Y(0)} L ${X(T0)} ${Y(0)} L ${X(T0)} ${Y(1)} L ${X(T5)} ${Y(1)}`;
    for (let t = T5; t <= S5.t1; t += 2 * DAY) p0 += ` L ${X(t)} ${Y(V0(t))}`;
    const p5 = `M ${X(S5.t0)} ${Y(0) + 4} L ${X(T5)} ${Y(0) + 4} L ${X(T5)} ${Y(1)} L ${X(S5.t1)} ${Y(1)}`;
    return `
    ${phase(2)}
    <svg id="vplot" ${S(0, P(96, 190, 1000, 585))} viewBox="0 0 820 480">
      <line x1="70" y1="${Y(0)}" x2="${70 + S5.W}" y2="${Y(0)}" stroke="var(--ink)" stroke-width="2"/>
      <line x1="70" y1="${Y(0)}" x2="70" y2="${Y(1) - 24}" stroke="var(--ink)" stroke-width="2"/>
      <text x="56" y="${Y(1) + 7}" text-anchor="end" font-size="20">1</text><text x="56" y="${Y(0) + 7}" text-anchor="end" font-size="20">0</text>
      <text x="20" y="${Y(.5)}" font-size="24" transform="rotate(-90 20 ${Y(.5)})" text-anchor="middle">𝒱(f, t_query)</text>
      <path d="${p0}" fill="none" stroke="var(--gray)" stroke-width="5" stroke-linejoin="round"/>
      <path d="${p5}" fill="none" stroke="var(--green)" stroke-width="5" stroke-linejoin="round"/>
      <text x="${(X(T0) + X(T5)) / 2}" y="${Y(1) + 28}" text-anchor="middle" font-size="17" fill="var(--muted)">#0 vigente → 1</text>
      <text x="${X(T5) + 14}" y="${Y(0) - 14}" font-size="17" fill="var(--muted)">#0 substituído: decai (τ = ${TAU} d)</text>
      <text x="${X(S5.t0) + 8}" y="${Y(0) - 12}" font-size="17" fill="var(--muted)">antes de existir → 0</text>
      <text x="${X(T0)}" y="${Y(0) + 28}" text-anchor="middle" font-size="17" fill="var(--muted)">${dateBR(T0, false)}</text>
      <text x="${X(T5)}" y="${Y(0) + 28}" text-anchor="middle" font-size="17" fill="var(--muted)">${dateBR(T5, false)}</text>
      <line id="qline" x1="0" y1="${Y(1) - 24}" x2="0" y2="${Y(0)}" stroke="var(--ink)" stroke-dasharray="6 5" stroke-width="2"/>
      <circle id="dot0" r="10" fill="var(--gray)" stroke="#fff" stroke-width="3"/><text id="lab0" font-size="21" font-weight="700" fill="var(--gray)" stroke="var(--paper)" stroke-width="6" paint-order="stroke"></text>
      <circle id="dot5" r="10" fill="var(--green)" stroke="#fff" stroke-width="3"/><text id="lab5" font-size="21" font-weight="700" fill="var(--green)" stroke="var(--paper)" stroke-width="6" paint-order="stroke"></text>
      <rect class="track" x="70" y="398" width="${S5.W}" height="10" rx="5" fill="var(--rule)"/>
      <path d="M ${X(TQ) - 8} 384 L ${X(TQ) + 8} 384 L ${X(TQ)} 394 Z" fill="var(--muted)"/>
      <text x="${X(TQ)}" y="376" text-anchor="middle" font-size="15" fill="var(--muted)">pergunta</text>
      <circle class="handle" id="handle" cy="403" r="17" fill="#fff" stroke="var(--ink)" stroke-width="3.5"/>
      <text id="qlab" y="450" text-anchor="middle" font-size="21"></text>
    </svg>
    <div ${S(0, P(96, 790, 1000), .4, "fade", "font:25px/1.6 var(--serif)")}>𝒱 = 1 se vigente · e<sup>−(t<sub>q</sub> − t<sub>end</sub>)/τ</sup> se substituído · 0 se ainda não existia</div>
    <div class="score" style="${P(96, 852, 1000)}font:600 29px/1.5 var(--serif)">score = ${num(LAMBDA, 1)} · similaridade + ${num(1 - LAMBDA, 1)} · 𝒱</div>
    <div class="code" ${S(1, P(1140, 205, 684, 300), 0, null, "white-space:pre-wrap;font-size:19px;line-height:1.55;padding:20px 26px")}><span class="file" style="padding:0 0 10px">validity_aware_retriever.py:85-90 · trecho do prompt</span>- <span style="color:var(--green);font-weight:700">[CURRENT / ACTIVE (Valid since: ${esc(node(5).valid_from)})]</span> ${esc(node(5).text)}

- <span style="color:var(--gray);font-weight:700">[HISTORICAL / SUPERSEDED (Valid: ${esc(node(0).valid_from)} to ${esc(node(0).valid_to)})]</span> ${esc(node(0).text)}</div>
    <div class="card" ${S(2, P(1140, 545, 440, 150), 0, "scale", "border-color:var(--green)")}>
      <div class="lbl">resposta da proposta</div>
      <div style="font:700 64px/1.1 var(--serif);color:var(--green);margin-top:4px">“${esc(CASE.answers.B)}” ✓</div></div>`;
  },
  mount(root) {
    const svg = root.querySelector("#vplot"), handle = root.querySelector("#handle"), track = root.querySelector(".track");
    const set = t => {
      t = Math.min(Math.max(t, S5.t0), S5.t1);
      if (Math.abs(t - TQ) < 3 * DAY) t = TQ;
      const x = S5.X(t), v0 = V0(t), v5 = V5(t);
      handle.setAttribute("cx", x);
      root.querySelector("#qline").setAttribute("x1", x); root.querySelector("#qline").setAttribute("x2", x);
      const d0 = root.querySelector("#dot0"), d5 = root.querySelector("#dot5");
      d0.setAttribute("cx", x); d0.setAttribute("cy", S5.Y(v0)); d5.setAttribute("cx", x); d5.setAttribute("cy", S5.Y(v5));
      const l0 = root.querySelector("#lab0"), l5 = root.querySelector("#lab5");
      const near = Math.abs(S5.Y(v0) - S5.Y(v5)) < 34;
      l0.setAttribute("x", x + 16); l0.setAttribute("y", S5.Y(v0) + (near ? 34 : -14)); l0.textContent = `#0: ${num(v0, 2)}`;
      l5.setAttribute("x", x + 16); l5.setAttribute("y", S5.Y(v5) - 14); l5.textContent = `#5: ${num(v5, 2)}`;
      const q = root.querySelector("#qlab"); q.setAttribute("x", x); q.textContent = `t_query = ${dateBR(t)}`;
    };
    const toT = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return S5.T(p.matrixTransform(svg.getScreenCTM().inverse()).x); };
    let drag = false;
    const start = e => { drag = true; root.classList.add("dragged"); handle.setPointerCapture?.(e.pointerId); set(toT(e)); e.preventDefault(); };
    handle.addEventListener("pointerdown", start); track.addEventListener("pointerdown", start);
    handle.addEventListener("pointermove", e => drag && set(toT(e)));
    addEventListener("pointerup", () => { drag = false; });
    this.reset = () => { root.classList.remove("dragged"); set(Date.UTC(2023, 9, 15)); };
    this.reset();
  }});

// ============ 6 — Como testamos ============
SCENES.push({ section: "Método", time: [145, 180], steps: 2, title: "Como testamos",
  source: "500 perguntas · results/*/eval_summary.json",
  html: () => {
    const p = pair("B0", "B", "knowledge-update"), b0 = accOf("B0", "knowledge-update").c;
    const td = "padding:14px 30px;border:2px solid var(--rule);font-size:30px;text-align:center";
    return `
    <div class="card" ${S(0, P(96, 220, 760, 330))}>
      <div class="lbl">protocolo</div>
      <div style="display:flex;gap:34px;align-items:center;margin-top:12px">
        <div class="big" style="font-size:110px">500</div>
        <div style="font-size:24px;line-height:1.5">perguntas do LongMemEval<br><span style="color:var(--muted);font-size:20px">arquivo distribuído com o HeLa-Mem<br>6 categorias de pergunta</span><br>GPT-4o-mini gera e julga<br><span style="color:var(--muted);font-size:20px">temperatura 0,7</span></div></div></div>
    <div class="card" ${S(1, P(940, 220, 880, 150), .9, null, "border-style:dashed;border-color:var(--blue)")}>
      <div class="lbl" style="color:var(--blue)">referência externa</div>
      <div style="font-size:25px;margin-top:8px"><b>Baseline fiel</b> <span style="color:var(--muted)">(A*)</span> — HeLa-Mem original, sem grafos vazios, parâmetros oficiais</div></div>
    <div class="card" ${S(1, P(940, 410, 380, 270), 0, null, "border-color:var(--gray)")}>
      <div class="lbl">versão sem tempo · B0</div>
      <div style="font-size:25px;line-height:1.6;margin-top:12px">mesmos fatos da proposta<br>todos vigentes<br>sem etiqueta<br>𝒱 = 1</div></div>
    <svg ${S(1, P(1322, 505, 116, 80), .3, "left")} viewBox="0 0 116 80"><path d="M6 40 H92" stroke="var(--ink)" stroke-width="5"/><path d="M90 24 L114 40 L90 56 Z" fill="var(--ink)"/></svg>
    <div class="card" ${S(1, P(1440, 410, 380, 270), .5, null, "border-color:var(--green)")}>
      <div class="lbl" style="color:var(--green)">proposta · B</div>
      <div style="font-size:25px;line-height:1.6;margin-top:12px">mesmos fatos<br>validade + supersessão<br>pertinência 𝒱<br>etiquetas no prompt</div></div>
    <div ${S(1, P(940, 705, 880), .7, "fade", "font-size:24px;font-weight:600")}>A única diferença entre as duas: o mecanismo temporal.</div>
    <div ${S(2, P(96, 590, 760, 380))}>
      <div class="lbl" style="margin-bottom:12px">McNemar exato, pareado · atualização de conhecimento (78)</div>
      <table style="border-collapse:collapse">
        <tr><td></td><td style="padding:8px 18px;color:var(--muted);font-size:20px;text-align:center">proposta<br>certo</td><td style="padding:8px 18px;color:var(--muted);font-size:20px;text-align:center">proposta<br>errado</td></tr>
        <tr><td style="padding:8px 18px;color:var(--muted);font-size:20px">sem tempo certo</td><td style="${td}">${b0 - p.losses}</td><td style="${td};border-color:var(--red);background:var(--red-soft);font-weight:700">${p.losses}</td></tr>
        <tr><td style="padding:8px 18px;color:var(--muted);font-size:20px">sem tempo errado</td><td style="${td};border-color:var(--green);background:var(--green-soft);font-weight:700">${p.gains}</td><td style="${td}">${78 - b0 - p.gains}</td></tr>
      </table>
      <div class="note" style="margin-top:14px">Só as células coloridas — quem mudou — entram no teste.</div></div>`;
  }});

// ============ 7 — Auditoria ============
SCENES.push({ section: "Método", time: [180, 213], steps: 2, title: "Auditoria: a primeira execução da baseline estava quebrada",
  source: "R06 §2.1 (vazios por bloco de 50) · R03 (baseline fiel)",
  html: () => {
    const sq = 20, gap = 4, colW = 5 * (sq + gap), bg = 18;
    let cells = "";
    D.baseline_empty_graphs.blocks.forEach((b, k) => {
      const x0 = k * (colW + bg), bd = `--bd:${(k * .12).toFixed(2)}s`;
      for (let i = 0; i < 50; i++) {
        const row = 9 - Math.floor(i / 5), col = i % 5;
        cells += `<rect class="cell ${i < b.empty ? "empty" : ""}" style="${bd}" x="${x0 + col * (sq + gap)}" y="${44 + row * (sq + gap)}" width="${sq}" height="${sq}" rx="3"/>`;
      }
      const pct = Math.round(100 * b.empty / b.n), hot = pct > 90;
      cells += `<text class="pctl" style="${bd}" x="${x0 + colW / 2 - 2}" y="28" text-anchor="middle" font-size="21" font-weight="${hot ? 700 : 400}" fill="${hot ? "var(--red)" : "var(--ink)"}">${pct}%</text>`;
    });
    const total = D.baseline_empty_graphs.blocks.reduce((s, b) => s + b.empty, 0), astar = accOf("Astar");
    return `
    <svg ${S(0, P(96, 220, 1400, 330))} viewBox="0 0 1400 330">${cells}
      <text x="0" y="318" font-size="19" fill="var(--muted)">ordem de execução →  blocos de 50 perguntas · cada quadrado é uma pergunta</text></svg>
    <div ${S(1, P(96, 575, 900), 1.2, "fade", "font-size:30px")}><b style="color:var(--red)">${total} de 500</b> memórias de fatos vazias — sem nenhum aviso</div>
    <div class="code" ${S(1, P(96, 635, 820, 250), 1.4, null, "font-size:19.5px")}>${code("hela_mem/encode_longmemeval.py", [[96, "try:"], [97, "    result = gpt_personality_analysis(...)"], [98, "    ..."], [124, "except Exception as e:", null, "hl"], [125, '    print(f"Knowledge extraction error: {e}")', "o erro vira só um print", "hl"]])}</div>
    <div class="card" ${S(2, P(960, 635, 420, 260), 1, "scale", "border-color:var(--green);background:var(--green-soft)")}>
      <div class="lbl" style="color:var(--green)">baseline fiel · A*</div>
      <div style="font-size:27px;line-height:1.5;margin-top:8px"><b>0 / 500</b> vazias · ${FACTS_ASTAR} fatos<br><b>${num(astar.pct)}%</b> de acerto (${astar.c}/500)</div>
      <div class="note" style="font-size:17px;margin-top:8px">causa da falha não isolada:<br>concorrência ou limite/cota da API</div></div>`;
  }});

// ============ 8 — Resultado principal ============
const kuClass = it => !it.correct.B0 && it.correct.B ? 0 : it.correct.B0 && it.correct.B ? 1 : !it.correct.B0 && !it.correct.B ? 2 : 3;
SCENES.push({ section: "Resultados", time: [213, 244], steps: 3, title: "Atualização de conhecimento: 14 acertos novos, nenhuma perda",
  source: "eval_results_b0 × eval_results · 78 perguntas de knowledge-update",
  html: () => {
    const items = [...D.ku_items].sort((a, b) => kuClass(a) - kuClass(b) || (a.id === CASE.id ? -1 : b.id === CASE.id ? 1 : 0));
    const sq = 60, g = 10, counts = [0, 1, 2, 3].map(k => items.filter(it => kuClass(it) === k).length);
    const cells = items.map((it, i) => {
      const x = (i % 13) * (sq + g), y = Math.floor(i / 13) * (sq + g), c = kuClass(it), isCase = it.id === CASE.id;
      return `<rect class="sq c${c}" style="--sd:${(i * .012).toFixed(3)}s" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="9" stroke="${c === 2 ? "var(--rule)" : "none"}" stroke-width="2"/>` +
        (isCase ? `<rect class="case-ring" x="${x - 6}" y="${y - 6}" width="${sq + 12}" height="${sq + 12}" rx="13" fill="none" stroke="var(--ink)" stroke-width="5"/><rect class="case-hit" x="${x - 6}" y="${y - 6}" width="${sq + 12}" height="${sq + 12}" fill="transparent"/>` : "");
    }).join("");
    const b0 = accOf("B0", "knowledge-update"), b = accOf("B", "knowledge-update");
    const leg = (c, txt, n) => `<span><i class="sw" style="${c}"></i>${txt} (${n})</span>`;
    return `
    <svg ${S(0, P(96, 225, 920, 440), 0, "fade")} viewBox="-8 -8 920 440">${cells}</svg>
    <div ${S(1, P(96, 670, 940), .6, "fade", "display:flex;gap:26px;font-size:19px;color:var(--muted)")}>
      ${leg("background:var(--green)", "passou a acertar", counts[0])}${leg("background:#cfe3d7", "já acertava", counts[1])}${leg("border:2px solid var(--rule)", "erra nas duas", counts[2])}${leg("background:var(--red)", "passou a errar", counts[3])}</div>
    <div ${S(1, P(1060, 225, 760), .3)}>
      <div class="lbl">versão sem tempo → proposta</div>
      <div style="font:700 70px/1.15 var(--serif);margin-top:8px"><span style="color:var(--gray)">${num(b0.pct)}%</span> → <span style="color:var(--green)">${num(b.pct)}%</span></div>
      <div style="font-size:24px;margin-top:10px">${pairTxt("B0", "B", "knowledge-update")} <span style="color:var(--muted);font-size:20px">· Holm 0,0015</span></div></div>
    <div class="card" ${S(2, P(1060, 470, 760, 235), 0, "scale")}>
      <div class="lbl">caso ${CASE.id}</div>
      <div style="font-size:23px;margin-top:6px">Quantos postais novos adicionei desde que voltei a colecionar? · gabarito <b>${esc(CASE.ground_truth)}</b></div>
      <div style="font-size:27px;margin-top:16px;color:var(--red)">versão sem tempo: “${esc(CASE.answers.B0)}” ✗</div>
      <div style="font-size:27px;margin-top:6px;color:var(--green);font-weight:700">proposta: “${esc(CASE.answers.B)}” ✓</div></div>
    <div ${S(3, P(96, 745, 1284), 0, null, "font-size:27px")}>Contra a <b style="color:var(--blue)">baseline fiel</b>: ${pairTxt("Astar", "B", "knowledge-update")}</div>`;
  },
  mount(root, api) {
    root.querySelector(".case-hit").addEventListener("click", () => { if (api.k() === 1) api.next(); });
  }});

// ============ 9 — Quadro completo ============
SCENES.push({ section: "Resultados", time: [244, 278], steps: 2, title: "No total, o ganho não é significativo",
  source: "eval_summary.json de A*, B0 e B · R07 (precisão por categoria)",
  html: () => {
    const groups = [
      ["g-total", "Total", null, "n = 500", `<b>+${num(accOf("B").pct - accOf("Astar").pct)} p.p.</b> vs baseline fiel · ${fmtP(pair("Astar", "B").p)} · não significativo`],
      ["ctx", "Atualização de conhecimento", "knowledge-update", "n = 78", "cena anterior"],
      ["g-tr", "Raciocínio temporal", "temporal-reasoning", "n = 133", `${pairTxt("B0", "B", "temporal-reasoning")} vs sem tempo · dentro do ruído`],
      ["g-ms", "Multi-sessão", "multi-session", "n = 133", `<b>${pairTxt("B0", "B", "multi-session")}</b> vs sem tempo<br>precisão das substituições aqui: 3 de 15`],
      ["", "Sessão única (3 categorias)", "ss", "n = 156", "fora da hipótese"],
    ];
    const conds = [["Astar", "var(--blue)", "baseline fiel"], ["B0", "var(--gray)", "sem tempo"], ["B", "var(--green)", "proposta"]];
    let y = 0, html = "";
    groups.forEach(([cls, name, t, n, ann], gi) => {
      const red = t === "multi-session";
      html += `<div class="grp ${cls}" style="${P(0, y, 1720, 98)}">
        <div style="${P(0, 4, 340)}"><div style="font-size:24px;font-weight:600;${red ? "color:var(--red)" : ""}">${name}</div><div style="font-size:17px;color:var(--muted)">${n}</div></div>`;
      conds.forEach(([c, color], k) => {
        const a = t === "ss" ? ssAgg(c) : accOf(c, t || undefined);
        html += `<div class="bar" style="${P(360, 4 + k * 32, a.pct * 7.4, 26)}background:${color};border-radius:3px;--bd:${(gi * .08 + k * .05).toFixed(2)}s"></div>
                 <div style="${P(370 + a.pct * 7.4, 4 + k * 32, 110)}font-size:19px;line-height:26px">${num(a.pct)}%</div>`;
      });
      html += `<div style="${P(1100, 14, 620)}font-size:20px;line-height:1.4;color:${red ? "var(--red)" : "var(--muted)"}">${ann}</div></div>`;
      y += 118;
    });
    const legend = conds.map(([c, color, l]) => `<span><i class="sw" style="background:${color}"></i>${l}</span>`).join("");
    return `<div style="${P(96, 215, 1728, 570)}">${html}</div>
      <div style="${P(456, 830, 900)}display:flex;gap:30px;font-size:19px">${legend}</div>`;
  }});

// ============ 10 — De onde vem o ganho ============
SCENES.push({ section: "Resultados", time: [278, 316], steps: 3, title: "De onde vem o ganho: as etiquetas",
  source: `R08 · eval_results_score_only, _tags_only · grafo real do item ${CASE.id}`,
  html: () => {
    const cell = (cond, label, x, y, k, d, color) => {
      const a = accOf(cond, "knowledge-update"), ans = CASE.answers[cond], ok = ans.trim().startsWith(CASE.ground_truth);
      const pr = cond === "B0" ? "referência" : pairTxt("B0", cond, "knowledge-update");
      return `<div class="card" ${S(k, P(x, y, 330, 250), d, "scale", `border-color:${color}`)}>
        <div class="lbl">${label}</div>
        <div style="font:700 54px/1.1 var(--serif);margin-top:8px;color:${color}">${num(a.pct)}%</div>
        <div style="font-size:18px;color:var(--muted)">${pr}</div>
        <div style="font-size:22px;margin-top:12px;color:${ok ? "var(--green)" : "var(--red)"}">postais: “${esc(ans)}” ${ok ? "✓" : "✗"}</div></div>`;
    };
    const facts = CASE.nodes.map((n, i) => {
      const hot = n.id === "0" || n.id === "5";
      return `<div style="${P(0, i * 48, 440, 40)}border-radius:8px;padding:8px 12px;font-size:16.5px;background:${hot ? "#fff" : "var(--gray-soft)"};border:2px solid ${hot ? "var(--ink)" : "transparent"};white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:${hot ? "var(--ink)" : "var(--muted)"}">#${n.id} ${esc(n.text)}</div>`;
    }).join("");
    const slotTxt = ["#0 · 17 postais", "#5 · 25 postais", "outro fato", "outro fato", "outro fato"];
    const slots = slotTxt.map((t, i) => `<div class="slot" style="${P(0, 40 + i * 62, 250, 52)}"></div>
      <div ${S(3, P(0, 40 + i * 62, 250, 52), .5 + i * .15, "left", `border-radius:10px;padding:12px 14px;font-size:18px;${i < 2 ? "background:#fff;border:2px solid var(--ink);font-weight:700" : "background:var(--gray-soft);color:var(--muted)"}`)}>${t}</div>`).join("");
    return `
    <div ${S(0, P(310, 205, 700), 0, "fade", "display:flex;font-size:19px;color:var(--muted);font-weight:600")}><span style="width:350px;text-align:center">pertinência 𝒱 desligada</span><span style="width:350px;text-align:center">pertinência 𝒱 ligada</span></div>
    <div ${S(0, P(96, 335, 190), 0, "fade", "font-size:19px;color:var(--muted);font-weight:600;text-align:right")}>etiquetas<br>desligadas</div>
    <div ${S(0, P(96, 605, 190), 0, "fade", "font-size:19px;color:var(--muted);font-weight:600;text-align:right")}>etiquetas<br>ligadas</div>
    ${cell("B0", "sem tempo · B0", 310, 245, 0, .2, "var(--gray)")}
    ${cell("score_only", "só 𝒱", 660, 245, 1, 0, "var(--gray)")}
    ${cell("tags_only", "só etiquetas", 310, 515, 2, 0, "var(--green)")}
    ${cell("B", "proposta · B (as duas)", 660, 515, 2, .4, "var(--green)")}
    <div class="lbl" ${S(3, P(1060, 205, 760), 0, "fade")}>os ${CASE.nodes.length} fatos deste caso (média geral: ${num(D.memory_size.mean_facts, 2)})</div>
    <div ${S(3, P(1060, 245, 440, 480), 0, "fade")}>${facts}</div>
    <svg ${S(3, P(1508, 380, 50, 60), .3, "left")} viewBox="0 0 50 60"><path d="M4 30 H34" stroke="var(--ink)" stroke-width="4"/><path d="M32 18 L48 30 L32 42 Z" fill="var(--ink)"/></svg>
    <div ${S(3, P(1568, 205, 252, 400), .2, "fade")}><div class="lbl">${D.memory_size.semantic_top_k} vagas da busca</div>${slots}</div>
    <div class="note" ${S(3, P(1568, 560, 252), 1.4, "fade", "font-size:15px")}>ilustração: os outros 3 dependem da busca</div>
    <div ${S(3, P(310, 800, 1070), 1.2, "fade", "font-size:23px;line-height:1.45")}>A busca traz <b>${D.memory_size.semantic_top_k}</b> fatos de ~9: o antigo e o novo entram juntos com ou sem 𝒱. <span style="color:var(--muted)">Reordenar não tira a contradição; rotular, sim.</span></div>
    <div class="note" ${S(3, P(310, 900, 1070), 1.6, "fade", "font-size:18px;font-style:italic")}>Em memórias maiores (LongMemEval completo, ~40 sessões), 𝒱 deve pesar mais na busca — não testado.</div>`;
  }});

// ============ 11 — Robustez ============
SCENES.push({ section: "Resultados", time: [316, 340], steps: 1, title: "Robustez: ruído do modelo e parâmetros",
  source: "eval_results_b_rerun · eval_results_l04, _l08, _tau30, _tau90 · R09",
  html: () => {
    const rr = pair("B", "Bprime"), rk = pair("B", "Bprime", "knowledge-update");
    const cfg = [["l04", "λ 0,4", "τ 60 d"], ["B", "λ 0,6", "τ 60 d"], ["l08", "λ 0,8", "τ 60 d"], ["tau30", "λ 0,6", "τ 30 d"], ["tau90", "λ 0,6", "τ 90 d"]];
    const Y = v => 420 - (v - 60) / 30 * 360, b0 = accOf("B0", "knowledge-update").pct;
    const vals = cfg.map(([c]) => accOf(c, "knowledge-update").pct), lo = Math.min(...vals), hi = Math.max(...vals);
    const pts = cfg.map(([c, l1, l2], i) => { const v = vals[i], x = 130 + i * 190;
      return `<g ${step(1, .4 + i * .15)}><circle cx="${x}" cy="${Y(v)}" r="14" fill="var(--green)"/><text x="${x}" y="${Y(v) - 26}" text-anchor="middle" font-size="23" font-weight="600">${num(v)}%</text></g>
        <text x="${x}" y="472" text-anchor="middle" font-size="20" fill="var(--muted)">${l1}</text><text x="${x}" y="498" text-anchor="middle" font-size="20" fill="var(--muted)">${l2}</text>`; }).join("");
    return `
    <div class="card" ${S(0, P(96, 230, 600, 540))}>
      <div class="lbl">a mesma proposta, duas rodadas</div>
      <div style="font:700 96px/1.1 var(--serif);margin-top:20px">${rr.gains + rr.losses}<span style="font-size:40px;color:var(--muted)"> / 500</span></div>
      <div style="font-size:23px">perguntas trocaram de resultado<br><span style="color:var(--muted)">(+${rr.gains} / −${rr.losses}, só pela aleatoriedade do modelo)</span></div>
      <div style="margin-top:36px;font-size:23px">atualização de conhecimento</div>
      <div style="font:700 56px/1.2 var(--serif);color:var(--green)">${num(accOf("B", "knowledge-update").pct)}% = ${num(accOf("Bprime", "knowledge-update").pct)}%</div>
      <div style="font-size:19px;color:var(--muted)">+${rk.gains} / −${rk.losses}</div></div>
    <div class="lbl" ${S(1, P(760, 230, 1060), 0, "fade")}>acerto em atualização · 5 configurações de λ e τ · todas p ≤ 0,0034 vs versão sem tempo</div>
    <svg ${S(1, P(740, 270, 1080, 510), 0, "fade")} viewBox="0 0 1080 510">
      <rect x="40" y="${Y(hi) - 8}" width="1000" height="${Y(lo) - Y(hi) + 16}" rx="6" fill="var(--green-soft)"/>
      <line x1="40" y1="${Y(b0)}" x2="1040" y2="${Y(b0)}" stroke="var(--gray)" stroke-width="3" stroke-dasharray="8 6"/>
      <text x="1040" y="${Y(b0) + 32}" text-anchor="end" font-size="21" fill="var(--gray)">versão sem tempo: ${num(b0)}%</text>
      ${pts}</svg>`;
  }});

// ============ 12 — Limitações ============
SCENES.push({ section: "Fechamento", time: [340, 377], steps: 2, title: "Limitações",
  source: "R05 Achado 10 · R07 · R05 Achado 11",
  html: () => {
    const boxes = (n, color, sz) => Array.from({ length: n }, () => `<i style="display:inline-block;width:${sz}px;height:${sz}px;margin:3px;border-radius:4px;background:${color}"></i>`).join("");
    const bar = (lbl, v, color) => `<div style="display:flex;align-items:center;gap:12px;margin-top:12px;font-size:21px"><span style="width:90px">${lbl}</span><div style="width:${v * 3.6}px;height:34px;background:${color};border-radius:4px"></div><b>${num(v, 0)}%</b></div>`;
    const bv = pair("B", "Bv2");
    return `
    <div class="card" ${S(0, P(96, 225, 540, 470))}>
      <div class="lbl">1 · só as sessões com a resposta</div>
      <div style="font-size:21px;margin-top:20px">arquivo do HeLa-Mem: 1 a 6</div><div style="margin-top:6px">${boxes(6, "var(--ink)", 30)}</div>
      <div style="font-size:21px;margin-top:22px">LongMemEval completo: ~40</div><div style="width:440px;margin-top:6px">${boxes(40, "var(--gray)", 30)}</div>
      <div class="note" style="margin-top:18px">sessões por pergunta — o arquivo equivale à variante <i>oracle</i>.</div></div>
    <div class="card" ${S(1, P(666, 225, 540, 470))}>
      <div class="lbl">2 · classificador restritivo (exploratório)</div>
      <div style="font-size:21px;margin-top:20px">precisão das substituições, auditada à mão (n = 45)</div>
      ${bar("B", 33.3, "var(--gray)")}${bar("restritivo", 48.9, "var(--orange)")}
      <div style="font-size:21px;margin-top:26px">acurácia no total: ${bv.gains} ganhos, ${bv.losses} perdas · ${fmtP(bv.p)}</div>
      <div class="note" style="margin-top:14px">dentro do ruído; escrito depois de ver os erros no teste.</div></div>
    <div class="card" ${S(2, P(1236, 225, 584, 470))}>
      <div class="lbl">3 · parâmetros de busca diferentes</div>
      <table style="margin-top:22px;font-size:22px;border-collapse:collapse;width:100%">
        <tr style="color:var(--muted)"><td></td><td style="padding:8px">baseline fiel</td><td style="padding:8px">família B</td></tr>
        <tr style="border-top:1px solid var(--rule)"><td style="padding:10px 8px;font-family:var(--mono)">MAX_FLIPPED</td><td style="padding:8px">3</td><td style="padding:8px">5</td></tr>
        <tr style="border-top:1px solid var(--rule)"><td style="padding:10px 8px;font-family:var(--mono)">KEYWORD_WEIGHT</td><td style="padding:8px">0,7</td><td style="padding:8px">0,5</td></tr></table>
      <div style="font-size:21px;margin-top:28px;line-height:1.6"><span style="color:var(--red)">afeta</span>: baseline fiel → proposta<br><span style="color:var(--green)">não afeta</span>: sem tempo → proposta</div></div>`;
  }});

// ============ 13 — Conclusão ============
SCENES.push({ section: "Fechamento", time: [377, 406], steps: 1, title: "Conclusão",
  source: "github.com/ataidefilipe/mestrado-dl-projeto",
  html: () => `
    <div ${S(0, P(96, 200, 1728), 0, "fade", "font:italic 24px/1.4 var(--serif);color:var(--muted)")}>Registrar quando um fato vale e quando foi substituído melhora uma memória associativa em atualização de conhecimento e raciocínio temporal?</div>
    <div class="card" ${S(0, P(96, 280, 1728, 130), .3, null, "border-color:var(--green);background:var(--green-soft)")}>
      <div style="font-size:31px"><b style="color:var(--green)">✓ Atualização de conhecimento: sim.</b> ${pairTxt("B0", "B", "knowledge-update")} sobre a versão sem tempo; estável no ruído e em λ, τ.</div></div>
    <div class="card" ${S(0, P(96, 430, 1728, 110), .6)}>
      <div style="font-size:31px"><b style="color:var(--muted)">— Total e raciocínio temporal:</b> ganho não demonstrado.</div></div>
    <div ${S(1, P(96, 590, 1728), 0, null, "font:600 46px/1.25 var(--serif)")}>Neste cenário, o que faz a diferença é dizer ao modelo o que é atual.</div>
    <div ${S(1, P(96, 700, 1284), .5, "fade", "display:flex;gap:16px;align-items:center;font-size:21px")}>
      <span style="color:var(--muted)">próximos passos:</span>
      <span class="chip" style="background:var(--blue-soft);color:var(--blue)">LongMemEval completo (~40 sessões)</span>
      <span class="chip" style="background:var(--blue-soft);color:var(--blue)">LoCoMo</span></div>
    <div ${S(1, P(96, 860, 1250), .8, "fade", "font-size:23px;color:var(--muted)")}>Código, dados e relatórios: <b style="color:var(--ink)">github.com/ataidefilipe/mestrado-dl-projeto</b></div>`});

// ---------- montagem ----------
const stage = document.getElementById("stage");
const style = document.createElement("style"); style.textContent = CSS; document.head.appendChild(style);
SCENES.forEach((sc, i) => {
  sc.n = i + 1;
  const el = document.createElement("section");
  el.className = `scene s${sc.n}`;
  el.innerHTML = sc.html() + chrome(sc);
  stage.insertBefore(el, document.getElementById("camguide"));
  sc.el = el;
});

// ---------- navegação ----------
let cur = 0, k = 0;
const api = { k: () => k, next: () => next() };
SCENES.forEach(sc => sc.mount && sc.mount(sc.el, api));

function apply(entering) {
  SCENES.forEach((sc, i) => {
    const on = i === cur;
    sc.el.classList.toggle("active", on);
    for (let j = 0; j <= sc.steps; j++) sc.el.classList.toggle(`k${j}`, on && j <= k && !entering);
    sc.el.querySelectorAll("[data-step]").forEach(e => e.classList.toggle("in", on && !entering && +e.dataset.step <= k));
  });
  if (entering) requestAnimationFrame(() => requestAnimationFrame(() => apply(false)));
  history.replaceState(null, "", `#${cur + 1}.${k}`);
  hud();
}
function go(s, step, entering) {
  const changed = s !== cur;
  if (changed && SCENES[cur].reset) SCENES[cur].reset();
  cur = s; k = step;
  apply(changed && entering);
}
function next() {
  startClock();
  if (k < SCENES[cur].steps) go(cur, k + 1);
  else if (cur < SCENES.length - 1) go(cur + 1, 0, true);
}
function prev() {
  if (k > 0) go(cur, k - 1);
  else if (cur > 0) go(cur - 1, SCENES[cur - 1].steps);
}

// ---------- escala ----------
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  stage.style.transform = `scale(${s})`;
  stage.style.left = `${(innerWidth - 1920 * s) / 2}px`;
  stage.style.top = `${(innerHeight - 1080 * s) / 2}px`;
}
addEventListener("resize", fit); fit();

// ---------- ensaio: cronômetro, câmera, cursor ----------
let t0 = null;
const startClock = () => { if (t0 === null) t0 = performance.now(); };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
function hud() {
  const el = document.getElementById("hud");
  if (!el.classList.contains("on")) return;
  const sc = SCENES[cur], el_s = t0 === null ? 0 : (performance.now() - t0) / 1000;
  const late = el_s > sc.time[1] + 3;
  el.innerHTML = `Cena ${sc.n}/${SCENES.length} · passo ${k}/${sc.steps} · <span class="${late ? "late" : ""}">⏱ ${mmss(el_s)}</span> · alvo ${mmss(sc.time[0])}–${mmss(sc.time[1])}`;
}
setInterval(hud, 500);
const ring = document.getElementById("ring");
addEventListener("pointermove", e => { ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px"; });
addEventListener("pointerdown", () => ring.classList.add("down"));
addEventListener("pointerup", () => ring.classList.remove("down"));

addEventListener("keydown", e => {
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  const key = e.key;
  if (["ArrowRight", "PageDown", " ", "Enter"].includes(key)) { e.preventDefault(); next(); }
  else if (["ArrowLeft", "PageUp", "Backspace"].includes(key)) { e.preventDefault(); prev(); }
  else if (key === "Home") go(0, 0, true);
  else if (key === "End") go(SCENES.length - 1, 0, true);
  else if (key === "f" || key === "F") document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  else if (key === "e" || key === "E") { document.getElementById("hud").classList.toggle("on"); hud(); }
  else if (key === "r" || key === "R") { t0 = null; hud(); }
  else if (key === "k" || key === "K") document.getElementById("camguide").classList.toggle("on");
  else if (key === "c" || key === "C") ring.classList.toggle("on");
});

// início (aceita #cena.passo, útil para ensaiar um trecho)
const m = /^#(\d+)(?:\.(\d+))?$/.exec(location.hash);
if (m) { cur = Math.min(Math.max(+m[1] - 1, 0), SCENES.length - 1); k = Math.min(+(m[2] || 0), SCENES[cur].steps); }
apply(true);
})();
