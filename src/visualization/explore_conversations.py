"""
Módulo para visualização e exploração do dataset LongMemEval-S e seus grafos de memória.

Gera um HTML autossuficiente (sem dependências externas) para leitura dos casos:
pergunta do teste, gabarito vs. resposta do modelo e o histórico de sessões em
ordem cronológica, com as sessões/mensagens de evidência destacadas.

Atalhos no HTML gerado: ↑/↓ (ou j/k) navegam entre casos, "/" foca a busca,
"e" pula para a primeira evidência.
"""

from __future__ import annotations

import argparse
import html
import json
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

TYPE_PT_NAMES: Dict[str, str] = {
    "temporal-reasoning": "Raciocínio Temporal",
    "knowledge-update": "Atualização de Conhecimento",
    "multi-session": "Múltiplas Sessões",
    "single-session-preference": "Preferência (Sessão Única)",
    "single-session-assistant": "Assistente (Sessão Única)",
    "single-session-user": "Usuário (Sessão Única)",
}


def load_dataset(dataset_path: Path) -> List[Dict[str, Any]]:
    with open(dataset_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data, list):
        raise ValueError(f"Formato inesperado de dataset em {dataset_path}. Esperava lista.")
    return data


def scan_pilot_and_results(results_dir: Optional[Path]) -> Dict[str, Dict[str, Any]]:
    """
    Mapeia os resultados de avaliação oficiais e arquivos de grafos gerados.
    Prioriza `longmemeval_baseline_full/eval_results` (que contém o run completo com 495 itens avaliados).
    """
    info_map: Dict[str, Dict[str, Any]] = {}
    if not results_dir or not results_dir.exists():
        return info_map

    # 1. Resultados de avaliação (o run completo sobrescreve o piloto)
    eval_dirs = [
        results_dir / "longmemeval_baseline_pilot" / "eval_results",
        results_dir / "longmemeval_baseline_full" / "eval_results",
    ]

    for edir in eval_dirs:
        if edir.exists():
            for p in edir.glob("result_*.json"):
                qid = p.stem.replace("result_", "")
                try:
                    with open(p, "r", encoding="utf-8") as rf:
                        res_data = json.load(rf)
                    info_map.setdefault(qid, {})["eval"] = {
                        "correct": res_data.get("correct"),
                        "generated_answer": res_data.get("generated_answer"),
                        "ground_truth": res_data.get("ground_truth"),
                        "eval_time": res_data.get("eval_time"),
                        "num_retrieved": res_data.get("num_retrieved"),
                        "num_nodes": res_data.get("num_nodes"),
                    }
                except Exception:
                    pass

    # 2. Grafos Hebbianos e HTMLs gerados
    for p in results_dir.rglob("*.json"):
        fname = p.name
        if fname.endswith("_hebbian.json"):
            qid = fname[:-len("_hebbian.json")]
            info_map.setdefault(qid, {})["has_hebbian"] = True
            info_map[qid]["hebbian_path"] = str(p.resolve())
            vis_html = p.parent / "visualizations" / f"{qid}_hebbian.html"
            if vis_html.exists():
                info_map[qid]["hebbian_html"] = str(vis_html.resolve())
        elif fname.endswith("_long_term_kb_graph.json"):
            qid = fname[:-len("_long_term_kb_graph.json")]
            info_map.setdefault(qid, {})["has_kb_graph"] = True
            info_map[qid]["kb_graph_path"] = str(p.resolve())
            vis_html = p.parent / "visualizations" / f"{qid}_long_term_kb_graph.html"
            if vis_html.exists():
                info_map[qid]["kb_graph_html"] = str(vis_html.resolve())

    return info_map


def _link_from(path: Optional[str], base_dir: Optional[Path]) -> Optional[str]:
    """Converte um caminho absoluto em link utilizável pelo HTML (relativo à saída quando possível)."""
    if not path:
        return None
    p = Path(path)
    if base_dir is not None:
        try:
            return Path(os.path.relpath(p, base_dir)).as_posix()
        except ValueError:  # drives diferentes no Windows
            pass
    return p.as_uri()


def _json_for_script(obj: Any) -> str:
    """Serializa para embutir em <script> sem permitir que '</script>' no conteúdo quebre a página."""
    return (
        json.dumps(obj, ensure_ascii=False)
        .replace("</", "<\\/")
        .replace(" ", "\\u2028")
        .replace(" ", "\\u2029")
    )


def build_clean_explorer_html(
    dataset: List[Dict[str, Any]],
    results_map: Dict[str, Dict[str, Any]],
    title: str = "Explorador da Base de Memória & Conversas",
    dataset_name: str = "longmemeval_s.json",
    limit: Optional[int] = None,
    output_dir: Optional[Path] = None,
) -> str:
    """Monta o HTML do explorador. `output_dir` permite gerar links relativos para os grafos."""
    items = dataset[:limit] if limit else dataset

    processed_items = []
    for idx, d in enumerate(items):
        qid = d.get("question_id", f"item_{idx}")
        qtype = d.get("question_type", "unknown")

        sessions = d.get("haystack_sessions", []) or []
        dates = d.get("haystack_dates", []) or []
        session_ids = d.get("haystack_session_ids", []) or []
        answer_ids = set(d.get("answer_session_ids", []) or [])

        clean_sessions = []
        for s_idx, s in enumerate(sessions):
            msgs = s if isinstance(s, list) else []
            sid = session_ids[s_idx] if s_idx < len(session_ids) else f"sessao_{s_idx}"
            clean_sessions.append({
                "id": sid,
                "date": dates[s_idx] if s_idx < len(dates) else "",
                "evidence": sid in answer_ids or any(m.get("has_answer") for m in msgs),
                "messages": [
                    {
                        "role": m.get("role", ""),
                        "content": str(m.get("content", "")).strip(),
                        "has_answer": bool(m.get("has_answer")),
                    }
                    for m in msgs
                ],
            })

        res_info = results_map.get(qid, {})
        processed_items.append({
            "idx": idx,
            "question_id": qid,
            "question_type": qtype,
            "type_label": TYPE_PT_NAMES.get(qtype, qtype),
            "question": d.get("question", ""),
            "answer": str(d.get("answer", "")),
            "question_date": d.get("question_date", ""),
            "sessions": clean_sessions,
            "has_hebbian": res_info.get("has_hebbian", False),
            "hebbian_html": _link_from(res_info.get("hebbian_html"), output_dir),
            "eval": res_info.get("eval"),
        })

    return (
        _HTML_TEMPLATE
        .replace("__TITLE__", html.escape(title))
        .replace("__DATASET__", html.escape(dataset_name))
        .replace("__TYPE_NAMES__", _json_for_script(TYPE_PT_NAMES))
        .replace("__DATA__", _json_for_script(processed_items))
    )


_HTML_TEMPLATE = r"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>__TITLE__</title>
<style>
  :root {
    --bg: #f6f6f4; --surface: #ffffff; --surface-2: #f0f0ed; --border: #e3e3df;
    --text: #1b1d21; --muted: #5d6470; --soft: #8b919a;
    --accent: #2563eb; --accent-soft: rgba(37, 99, 235, .08);
    --user-bg: #eaf1fe; --user-border: #d3e1fb;
    --ok: #15803d; --ok-bg: #edf8f1; --ok-border: #bfe5cc;
    --bad: #b91c1c; --bad-bg: #fdf1f1; --bad-border: #f3c9c9;
    --gold: #9a6200; --gold-bg: #fdf6e3; --gold-border: #e7c56c;
    --shadow: 0 1px 2px rgba(0, 0, 0, .04);
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0d1117; --surface: #151b23; --surface-2: #1b232d; --border: #27303c;
      --text: #e6e9ee; --muted: #9ba5b3; --soft: #6c7786;
      --accent: #6ea8fe; --accent-soft: rgba(110, 168, 254, .12);
      --user-bg: #172437; --user-border: #23385a;
      --ok: #4ade80; --ok-bg: rgba(74, 222, 128, .07); --ok-border: rgba(74, 222, 128, .3);
      --bad: #f87171; --bad-bg: rgba(248, 113, 113, .07); --bad-border: rgba(248, 113, 113, .3);
      --gold: #fbbf24; --gold-bg: rgba(251, 191, 36, .07); --gold-border: rgba(251, 191, 36, .45);
      --shadow: none;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"] {
    --bg: #0d1117; --surface: #151b23; --surface-2: #1b232d; --border: #27303c;
    --text: #e6e9ee; --muted: #9ba5b3; --soft: #6c7786;
    --accent: #6ea8fe; --accent-soft: rgba(110, 168, 254, .12);
    --user-bg: #172437; --user-border: #23385a;
    --ok: #4ade80; --ok-bg: rgba(74, 222, 128, .07); --ok-border: rgba(74, 222, 128, .3);
    --bad: #f87171; --bad-bg: rgba(248, 113, 113, .07); --bad-border: rgba(248, 113, 113, .3);
    --gold: #fbbf24; --gold-bg: rgba(251, 191, 36, .07); --gold-border: rgba(251, 191, 36, .45);
    --shadow: none;
    color-scheme: dark;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { height: 100%; }
  body {
    font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    background: var(--bg); color: var(--text);
    display: flex; flex-direction: column; overflow: hidden;
  }
  button { font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
  code, .mono { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: .85em; }
  :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

  /* ---------- Topo ---------- */
  header {
    display: flex; align-items: center; gap: 12px;
    padding: 10px 20px; background: var(--surface); border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  header h1 { font-size: 15px; font-weight: 650; }
  header .sub { font-size: 13px; color: var(--soft); }
  header .spacer { flex: 1; }
  .icon-btn {
    padding: 4px 10px; border: 1px solid var(--border); border-radius: 6px;
    font-size: 12px; color: var(--muted);
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }
  .kbd-hint { font-size: 12px; color: var(--soft); }
  kbd {
    font: 11px ui-monospace, Consolas, monospace; padding: 1px 5px;
    border: 1px solid var(--border); border-bottom-width: 2px; border-radius: 4px; background: var(--surface-2);
  }

  #layout { flex: 1; display: flex; min-height: 0; }

  /* ---------- Lista lateral ---------- */
  #sidebar {
    width: 340px; flex-shrink: 0; display: flex; flex-direction: column;
    background: var(--surface); border-right: 1px solid var(--border);
  }
  .controls { padding: 12px; display: flex; flex-direction: column; gap: 8px; border-bottom: 1px solid var(--border); }
  .controls input, .controls select {
    width: 100%; padding: 7px 10px; font: inherit; font-size: 13px;
    color: var(--text); background: var(--bg); border: 1px solid var(--border); border-radius: 6px;
  }
  .controls input:focus, .controls select:focus { outline: none; border-color: var(--accent); }
  .controls .row { display: flex; gap: 8px; }
  .summary { font-size: 12px; color: var(--muted); }
  .summary b { color: var(--text); font-weight: 600; }

  #items { flex: 1; overflow-y: auto; list-style: none; }
  #items li {
    padding: 10px 14px 10px 12px; border-bottom: 1px solid var(--border);
    border-left: 3px solid transparent; cursor: pointer;
  }
  #items li:hover { background: var(--surface-2); }
  #items li.selected { background: var(--accent-soft); border-left-color: var(--accent); }
  .li-top { display: flex; align-items: center; gap: 6px; font-size: 11.5px; color: var(--soft); margin-bottom: 2px; }
  .li-top .type { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .li-q {
    font-size: 13.5px; line-height: 1.4; color: var(--text);
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
  .dot.ok { background: var(--ok); }
  .dot.bad { background: var(--bad); }
  .dot.na { border: 1px solid var(--soft); }
  .empty-list { padding: 24px 14px; font-size: 13px; color: var(--soft); text-align: center; }

  /* ---------- Painel principal ---------- */
  #main { flex: 1; overflow-y: auto; scroll-behavior: smooth; }
  .wrap { max-width: 880px; margin: 0 auto; padding: 28px 28px 80px; }

  .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 12.5px; color: var(--muted); }
  .chip {
    display: inline-block; padding: 1px 8px; border-radius: 999px;
    background: var(--surface-2); border: 1px solid var(--border); color: var(--text); font-size: 12px;
  }
  .meta a { color: var(--accent); text-decoration: none; }
  .meta a:hover { text-decoration: underline; }
  .copy { color: var(--muted); }
  .copy:hover { color: var(--accent); }
  .nav { margin-left: auto; display: flex; gap: 4px; }

  h2.question { font-size: 22px; line-height: 1.35; font-weight: 650; margin: 10px 0 20px; letter-spacing: -.01em; }

  .answers { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .ans { border: 1px solid var(--border); background: var(--surface); border-radius: 10px; padding: 12px 16px; box-shadow: var(--shadow); }
  .ans-label { display: flex; align-items: center; justify-content: space-between; gap: 8px;
    font-size: 11.5px; font-weight: 600; letter-spacing: .04em; text-transform: uppercase; color: var(--muted); margin-bottom: 4px; }
  .ans-value { font-size: 15.5px; font-weight: 500; white-space: pre-wrap; word-break: break-word; }
  .ans-foot { margin-top: 8px; font-size: 12px; color: var(--soft); }
  .ans.truth { border-color: var(--gold-border); background: var(--gold-bg); }
  .ans.truth .ans-label { color: var(--gold); }
  .ans.ok { border-color: var(--ok-border); background: var(--ok-bg); }
  .ans.bad { border-color: var(--bad-border); background: var(--bad-bg); }
  .ans.na .ans-value { color: var(--soft); font-style: italic; font-weight: 400; }
  .verdict { font-size: 11.5px; font-weight: 700; letter-spacing: .04em; }
  .verdict.ok { color: var(--ok); } .verdict.bad { color: var(--bad); }

  /* ---------- Histórico ---------- */
  .history-head {
    display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px;
    margin: 36px 0 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);
  }
  .history-head h3 { font-size: 15px; font-weight: 650; }
  .history-head .stat { font-size: 13px; color: var(--muted); }
  .history-head .actions { margin-left: auto; display: flex; gap: 6px; }

  .timeline { display: flex; flex-direction: column; gap: 10px; }
  .session { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; box-shadow: var(--shadow); }
  .session.is-evidence { border-color: var(--gold-border); }
  .s-head {
    width: 100%; display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    padding: 10px 14px; text-align: left; font-size: 13px; border-radius: 10px;
  }
  .s-head:hover { background: var(--surface-2); }
  .chev { width: 14px; color: var(--soft); transition: transform .15s; }
  .session.open .chev { transform: rotate(90deg); }
  .s-title { font-weight: 600; }
  .s-date { color: var(--muted); }
  .s-rel { color: var(--soft); }
  .s-head .spacer { flex: 1; }
  .s-count { color: var(--soft); font-size: 12px; }
  .tag { font-size: 11px; font-weight: 600; padding: 1px 7px; border-radius: 999px; }
  .tag.ev { color: var(--gold); background: var(--gold-bg); border: 1px solid var(--gold-border); }
  .s-preview {
    padding: 0 14px 10px 38px; font-size: 13px; color: var(--soft);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .session.open .s-preview { display: none; }
  .session:not(.open) .s-body { display: none; }
  .s-body { padding: 6px 16px 16px; display: flex; flex-direction: column; gap: 14px; border-top: 1px solid var(--border); padding-top: 16px; }

  .msg { display: flex; flex-direction: column; max-width: 82%; }
  .msg.user { align-self: flex-end; align-items: flex-end; }
  .msg.ai { align-self: flex-start; }
  .msg-role { font-size: 11.5px; color: var(--soft); margin: 0 4px 3px; display: flex; gap: 6px; align-items: center; }
  .msg-text {
    padding: 9px 13px; border-radius: 12px; font-size: 14.5px; line-height: 1.6;
    white-space: pre-wrap; word-break: break-word; border: 1px solid var(--border);
  }
  .msg.user .msg-text { background: var(--user-bg); border-color: var(--user-border); border-bottom-right-radius: 4px; }
  .msg.ai .msg-text { background: var(--surface-2); border-bottom-left-radius: 4px; }
  .msg.evidence .msg-text { background: var(--gold-bg); border-color: var(--gold-border); box-shadow: inset 3px 0 0 var(--gold); }
  .msg-text.clamped {
    max-height: 11.5em; overflow: hidden;
    -webkit-mask-image: linear-gradient(to bottom, #000 65%, transparent);
    mask-image: linear-gradient(to bottom, #000 65%, transparent);
  }
  .more { margin: 4px 6px 0; font-size: 12.5px; color: var(--accent); }
  .more:hover { text-decoration: underline; }
  .flash .msg-text { animation: flash 1.4s ease-out; }
  @keyframes flash { 0%, 30% { box-shadow: 0 0 0 3px var(--gold-border); } 100% { box-shadow: inset 3px 0 0 var(--gold); } }

  .q-marker {
    display: flex; align-items: center; gap: 10px; margin-top: 6px;
    font-size: 12.5px; color: var(--muted);
  }
  .q-marker::before, .q-marker::after { content: ""; flex: 1; border-top: 1px dashed var(--border); }
  .placeholder { margin: 120px auto; text-align: center; color: var(--soft); }

  @media (max-width: 820px) {
    body { overflow: auto; }
    #layout { flex-direction: column; }
    #sidebar { width: 100%; height: 42vh; border-right: 0; border-bottom: 1px solid var(--border); }
    #main { overflow: visible; }
    .wrap { padding: 20px 16px 60px; }
    .answers { grid-template-columns: 1fr; }
    .msg { max-width: 94%; }
    .kbd-hint, header .sub { display: none; }
  }
</style>
</head>
<body>
<header>
  <h1>__TITLE__</h1>
  <span class="sub">__DATASET__</span>
  <span class="spacer"></span>
  <span class="kbd-hint"><kbd>↑</kbd> <kbd>↓</kbd> navegar · <kbd>/</kbd> buscar · <kbd>e</kbd> evidência</span>
  <button class="icon-btn" id="theme-btn" title="Alternar tema">Tema</button>
</header>

<div id="layout">
  <aside id="sidebar">
    <div class="controls">
      <input id="search" type="search" placeholder="Buscar na pergunta, gabarito ou ID…" autocomplete="off">
      <div class="row">
        <select id="type-filter" aria-label="Categoria"></select>
        <select id="status-filter" aria-label="Resultado">
          <option value="">Todos os resultados</option>
          <option value="correct">Acertos</option>
          <option value="incorrect">Erros</option>
          <option value="unevaluated">Sem avaliação</option>
          <option value="with_graph">Com grafo</option>
        </select>
      </div>
      <div class="summary" id="summary"></div>
    </div>
    <ul id="items"></ul>
  </aside>

  <main id="main">
    <div class="wrap" id="detail"><p class="placeholder">Selecione um caso na lista.</p></div>
  </main>
</div>

<script>
const DATA = __DATA__;
const TYPE_NAMES = __TYPE_NAMES__;
const LONG_MSG = 700;

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const isOk = (it) => !!it.eval && (it.eval.correct === 1 || it.eval.correct === true);

let filtered = DATA.slice();
let current = null;

/* ---------- Tema ---------- */
function applyTheme(t) {
  if (t) document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
}
try { applyTheme(localStorage.getItem('lme-theme')); } catch (e) {}
$('#theme-btn').onclick = () => {
  const dark = getComputedStyle(document.documentElement).colorScheme.includes('dark');
  const next = dark ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('lme-theme', next); } catch (e) {}
};

/* ---------- Datas ---------- */
function parseDate(s) {
  const m = /(\d{4})\/(\d{1,2})\/(\d{1,2})(?:\D+(\d{1,2}):(\d{2}))?/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) : null;
}
function fmtDate(s) {
  const d = parseDate(s);
  if (!d) return esc(s || 'sem data');
  const day = d.toLocaleDateString('pt-BR', {weekday: 'short', day: '2-digit', month: 'short', year: 'numeric'});
  const hour = d.toLocaleTimeString('pt-BR', {hour: '2-digit', minute: '2-digit'});
  return `${day} · ${hour}`;
}
function relToQuestion(d, q) {
  if (!d || !q) return '';
  const days = Math.round((Date.UTC(q.getFullYear(), q.getMonth(), q.getDate()) - Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
  if (days === 0) return 'mesmo dia da pergunta';
  const n = Math.abs(days);
  return `${n} ${n === 1 ? 'dia' : 'dias'} ${days > 0 ? 'antes' : 'depois'} da pergunta`;
}

/* ---------- Filtros e lista ---------- */
const typeCounts = {};
DATA.forEach((it) => { typeCounts[it.question_type] = (typeCounts[it.question_type] || 0) + 1; });
$('#type-filter').innerHTML = `<option value="">Todas as categorias (${DATA.length})</option>` +
  Object.keys(typeCounts).sort((a, b) => (TYPE_NAMES[a] || a).localeCompare(TYPE_NAMES[b] || b))
    .map((t) => `<option value="${esc(t)}">${esc(TYPE_NAMES[t] || t)} (${typeCounts[t]})</option>`).join('');

function applyFilters() {
  const q = $('#search').value.toLowerCase().trim();
  const t = $('#type-filter').value;
  const st = $('#status-filter').value;
  filtered = DATA.filter((it) => {
    if (t && it.question_type !== t) return false;
    if (st === 'correct' && !isOk(it)) return false;
    if (st === 'incorrect' && (!it.eval || isOk(it))) return false;
    if (st === 'unevaluated' && it.eval) return false;
    if (st === 'with_graph' && !it.has_hebbian) return false;
    if (q && !(it.question.toLowerCase().includes(q) || it.answer.toLowerCase().includes(q) || it.question_id.toLowerCase().includes(q))) return false;
    return true;
  });
  renderList();
}

function renderList() {
  const evald = filtered.filter((it) => it.eval);
  const ok = evald.filter(isOk).length;
  $('#summary').innerHTML = `<b>${filtered.length}</b> casos` +
    (evald.length ? ` · ${evald.length} avaliados · <b>${(100 * ok / evald.length).toFixed(1)}%</b> de acerto` : '');

  if (!filtered.length) {
    $('#items').innerHTML = '<li class="empty-list">Nenhum caso corresponde aos filtros.</li>';
    return;
  }
  $('#items').innerHTML = filtered.map((it) => {
    const dot = it.eval ? (isOk(it) ? 'ok' : 'bad') : 'na';
    const dotTitle = it.eval ? (isOk(it) ? 'Acertou' : 'Errou') : 'Sem avaliação';
    return `<li data-idx="${it.idx}" class="${current && current.idx === it.idx ? 'selected' : ''}">
      <div class="li-top"><span class="dot ${dot}" title="${dotTitle}"></span><span class="type">${esc(it.type_label)}</span><span class="mono">#${it.idx + 1}</span></div>
      <div class="li-q">${esc(it.question)}</div></li>`;
  }).join('');
}

$('#items').addEventListener('click', (e) => {
  const li = e.target.closest('li[data-idx]');
  if (li) select(+li.dataset.idx);
});
let searchTimer;
$('#search').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(applyFilters, 120); });
$('#type-filter').addEventListener('change', applyFilters);
$('#status-filter').addEventListener('change', applyFilters);

/* ---------- Detalhe ---------- */
function select(idx, {scrollList = false} = {}) {
  const it = DATA[idx];
  if (!it) return;
  current = it;
  document.querySelectorAll('#items li.selected').forEach((li) => li.classList.remove('selected'));
  const li = document.querySelector(`#items li[data-idx="${idx}"]`);
  if (li) { li.classList.add('selected'); if (scrollList) li.scrollIntoView({block: 'nearest'}); }
  try { history.replaceState(null, '', '#' + encodeURIComponent(it.question_id)); } catch (e) {}
  renderDetail(it);
  $('#main').scrollTop = 0;
}

function renderDetail(it) {
  const qDate = parseDate(it.question_date);
  const evCount = it.sessions.filter((s) => s.evidence).length;
  const msgCount = it.sessions.reduce((n, s) => n + s.messages.length, 0);

  let model;
  if (it.eval) {
    const ok = isOk(it);
    const foot = [];
    if (it.eval.num_retrieved != null) foot.push(`${it.eval.num_retrieved} memórias recuperadas`);
    if (it.eval.num_nodes != null) foot.push(`${it.eval.num_nodes} nós no grafo`);
    if (typeof it.eval.eval_time === 'number') foot.push(`${it.eval.eval_time.toFixed(1)} s`);
    model = `<div class="ans ${ok ? 'ok' : 'bad'}">
      <div class="ans-label"><span>Resposta do modelo</span><span class="verdict ${ok ? 'ok' : 'bad'}">${ok ? '✓ Acertou' : '✗ Errou'}</span></div>
      <div class="ans-value">${esc(it.eval.generated_answer || '(resposta vazia)')}</div>
      ${foot.length ? `<div class="ans-foot">${foot.join(' · ')}</div>` : ''}</div>`;
  } else {
    model = `<div class="ans na"><div class="ans-label"><span>Resposta do modelo</span></div>
      <div class="ans-value">Sem resultado de avaliação para este caso</div></div>`;
  }

  const pos = filtered.findIndex((x) => x.idx === it.idx);
  const graph = it.hebbian_html ? `<a href="${esc(it.hebbian_html)}" target="_blank" rel="noopener">Abrir grafo Hebbiano ↗</a>` : '';

  $('#detail').innerHTML = `
    <div class="meta">
      <span class="chip">${esc(it.type_label)}</span>
      <span>Perguntado em ${fmtDate(it.question_date)}</span>
      <button class="copy mono" id="copy-id" title="Copiar ID">${esc(it.question_id)}</button>
      ${graph}
      <span class="nav">
        <button class="icon-btn" id="prev" ${pos <= 0 ? 'disabled' : ''} title="Anterior (↑)">↑</button>
        <button class="icon-btn" id="next" ${pos < 0 || pos >= filtered.length - 1 ? 'disabled' : ''} title="Próximo (↓)">↓</button>
      </span>
    </div>
    <h2 class="question">${esc(it.question)}</h2>
    <div class="answers">
      <div class="ans truth"><div class="ans-label"><span>Gabarito</span></div><div class="ans-value">${esc(it.answer)}</div></div>
      ${model}
    </div>

    <div class="history-head">
      <h3>Histórico de conversas</h3>
      <span class="stat">${it.sessions.length} ${it.sessions.length === 1 ? 'sessão' : 'sessões'} · ${msgCount} mensagens · ${evCount} com evidência</span>
      <span class="actions">
        ${evCount ? '<button class="icon-btn" id="goto-ev" title="Ir para evidência (e)">Ir para evidência</button>' : ''}
        <button class="icon-btn" id="expand-all">Expandir todas</button>
        <button class="icon-btn" id="collapse-all">Recolher todas</button>
      </span>
    </div>
    <div class="timeline">${renderSessions(it, qDate)}</div>`;

  $('#prev').onclick = () => step(-1);
  $('#next').onclick = () => step(1);
  $('#copy-id').onclick = (e) => {
    navigator.clipboard?.writeText(it.question_id).then(() => {
      e.target.textContent = 'copiado ✓';
      setTimeout(() => { e.target.textContent = it.question_id; }, 1000);
    }).catch(() => {});
  };
  $('#expand-all').onclick = () => document.querySelectorAll('.session').forEach((s) => s.classList.add('open'));
  $('#collapse-all').onclick = () => document.querySelectorAll('.session').forEach((s) => s.classList.remove('open'));
  if (evCount) $('#goto-ev').onclick = gotoEvidence;
}

function renderSessions(it, qDate) {
  const list = it.sessions.map((s, i) => ({...s, i, d: parseDate(s.date)}));
  list.sort((a, b) => (a.d && b.d ? a.d - b.d : a.i - b.i));

  const html = list.map((s, n) => {
    const firstUser = s.messages.find((m) => m.role === 'user') || s.messages[0];
    const msgs = s.messages.map((m) => {
      const user = m.role === 'user';
      const long = m.content.length > LONG_MSG;
      return `<div class="msg ${user ? 'user' : 'ai'} ${m.has_answer ? 'evidence' : ''}">
        <div class="msg-role">${user ? 'Usuário' : 'Assistente'}${m.has_answer ? '<span class="tag ev">evidência</span>' : ''}</div>
        <div class="msg-text${long && !m.has_answer ? ' clamped' : ''}">${esc(m.content)}</div>${long && !m.has_answer ? '<button class="more">Mostrar mais</button>' : ''}</div>`;
    }).join('');
    const rel = relToQuestion(s.d, qDate);
    return `<section class="session ${s.evidence ? 'is-evidence open' : ''}">
      <button class="s-head" aria-label="Expandir ou recolher sessão">
        <span class="chev">▶</span>
        <span class="s-title">Sessão ${n + 1}</span>
        <span class="s-date">${fmtDate(s.date)}</span>
        ${rel ? `<span class="s-rel">· ${rel}</span>` : ''}
        <span class="spacer"></span>
        ${s.evidence ? '<span class="tag ev">evidência</span>' : ''}
        <span class="s-count">${s.messages.length} msgs</span>
      </button>
      <div class="s-preview">${firstUser ? esc(firstUser.content.slice(0, 220)) : ''}</div>
      <div class="s-body">${msgs}</div>
    </section>`;
  }).join('');

  return html + `<div class="q-marker">Pergunta feita em ${fmtDate(it.question_date)}</div>`;
}

$('#detail').addEventListener('click', (e) => {
  const head = e.target.closest('.s-head');
  if (head) { head.parentElement.classList.toggle('open'); return; }
  const more = e.target.closest('.more');
  if (more) {
    const text = more.previousElementSibling;
    const clamped = text.classList.toggle('clamped');
    more.textContent = clamped ? 'Mostrar mais' : 'Mostrar menos';
  }
});

function gotoEvidence() {
  const target = document.querySelector('.msg.evidence') || document.querySelector('.session.is-evidence');
  if (!target) return;
  const sess = target.closest('.session');
  if (sess) sess.classList.add('open');
  target.scrollIntoView({behavior: 'smooth', block: 'center'});
  target.classList.remove('flash'); void target.offsetWidth; target.classList.add('flash');
}

function step(delta) {
  if (!filtered.length) return;
  const pos = current ? filtered.findIndex((x) => x.idx === current.idx) : -1;
  const next = filtered[Math.min(filtered.length - 1, Math.max(0, pos + delta))];
  if (next && (!current || next.idx !== current.idx)) select(next.idx, {scrollList: true});
}

document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); step(-1); }
  else if (e.key === '/') { e.preventDefault(); $('#search').focus(); }
  else if (e.key === 'e') gotoEvidence();
});

/* ---------- Início ---------- */
renderList();
const fromHash = decodeURIComponent(location.hash.slice(1));
const start = DATA.find((x) => x.question_id === fromHash) || DATA[0];
if (start) select(start.idx, {scrollList: true});
</script>
</body>
</html>
"""


def generate_conversations_explorer(
    dataset_path: Path,
    results_dir: Optional[Path] = None,
    output_html: Optional[Path] = None,
    limit: Optional[int] = None,
) -> Path:
    if not dataset_path.exists():
        raise FileNotFoundError(f"Dataset não encontrado em: {dataset_path}")

    dataset = load_dataset(dataset_path)
    results_map = scan_pilot_and_results(results_dir)

    if output_html is None:
        out_dir = dataset_path.parent / "visualizations"
        out_dir.mkdir(parents=True, exist_ok=True)
        output_html = out_dir / "explorador_conversas.html"
    else:
        output_html.parent.mkdir(parents=True, exist_ok=True)

    html_content = build_clean_explorer_html(
        dataset=dataset,
        results_map=results_map,
        title="Explorador de Memória & Avaliação",
        dataset_name=dataset_path.name,
        limit=limit,
        output_dir=output_html.parent,
    )

    with open(output_html, "w", encoding="utf-8") as f:
        f.write(html_content)

    return output_html


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Gera um explorador HTML para inspecionar testes, respostas e histórico de conversas."
    )
    parser.add_argument(
        "--dataset",
        "-d",
        type=str,
        default="external/HeLa-Mem/data/longmemeval_s.json",
        help="Caminho para o JSON do dataset",
    )
    parser.add_argument(
        "--results",
        "-r",
        type=str,
        default="results",
        help="Diretório onde os grafos e resultados de avaliação estão salvos",
    )
    parser.add_argument(
        "--output",
        "-o",
        type=str,
        default="reports/visualizations/explorador_conversas.html",
        help="Caminho de saída do HTML",
    )
    parser.add_argument(
        "--limit",
        "-l",
        type=int,
        default=None,
        help="Limite de exemplos a carregar (opcional)",
    )
    args = parser.parse_args()

    dataset_path = Path(args.dataset).resolve()
    results_dir = Path(args.results).resolve() if args.results else None
    output_html = Path(args.output).resolve() if args.output else None

    out_path = generate_conversations_explorer(
        dataset_path=dataset_path,
        results_dir=results_dir,
        output_html=output_html,
        limit=args.limit,
    )
    print(f"\n[Sucesso] Explorador gerado em:\n{out_path}")


if __name__ == "__main__":
    main()
