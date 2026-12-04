"""
Gera docs/video/data.js com todos os números usados no vídeo final.

Nenhum número do deck deve ser digitado à mão: as acurácias, as comparações
pareadas (McNemar exato), os itens de knowledge-update, o grafo do caso dos
cartões-postais e a contagem de grafos vazios por bloco saem daqui.

Uso:
    python src/visualization/build_video_data.py
"""

import json
import re
from math import comb
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[2]
RES = ROOT / "results"
OUT = ROOT / "docs" / "video" / "data.js"
DATASET = ROOT / "external" / "HeLa-Mem" / "data" / "longmemeval_s.json"
R06 = ROOT / "reports" / "analysis" / "R06_diagnostico_baseline_e_ruido_Bprime_Bv2_20261105.md"

CASE_ID = "01493427"  # fio condutor: cartões-postais

CONDITIONS = {
    "A": RES / "longmemeval_baseline_full/eval_results",
    "Astar": RES / "longmemeval_baseline_fiel/eval_results",
    "B0": RES / "longmemeval_temporal_full/eval_results_b0",
    "B": RES / "longmemeval_temporal_full/eval_results",
    "Bprime": RES / "longmemeval_temporal_full/eval_results_b_rerun",
    "Bv2": RES / "longmemeval_temporal_v2/eval_results",
    "score_only": RES / "longmemeval_temporal_full/eval_results_score_only",
    "tags_only": RES / "longmemeval_temporal_full/eval_results_tags_only",
    "l04": RES / "longmemeval_temporal_full/eval_results_l04",
    "l08": RES / "longmemeval_temporal_full/eval_results_l08",
    "tau30": RES / "longmemeval_temporal_full/eval_results_tau30",
    "tau90": RES / "longmemeval_temporal_full/eval_results_tau90",
}

# Comparações pareadas mostradas no vídeo: (de, para, categoria ou None = total)
PAIRS = [
    ("B0", "B", "knowledge-update"),
    ("Astar", "B", "knowledge-update"),
    ("Astar", "B", None),
    ("B0", "B", "multi-session"),
    ("B0", "B", "temporal-reasoning"),
    ("Astar", "B", "temporal-reasoning"),
    ("B0", "score_only", "knowledge-update"),
    ("B0", "tags_only", "knowledge-update"),
    ("B", "Bprime", None),
    ("B", "Bprime", "knowledge-update"),
    ("B", "Bv2", None),
    ("B0", "l04", "knowledge-update"),
    ("B0", "l08", "knowledge-update"),
    ("B0", "tau30", "knowledge-update"),
    ("B0", "tau90", "knowledge-update"),
]


def is_correct(item):
    return str(item.get("correct")).strip().lower() in ("1", "true")


def mcnemar_exact(gains, losses):
    n = gains + losses
    if n == 0:
        return 1.0
    k = min(gains, losses)
    return min(1.0, 2 * sum(comb(n, i) for i in range(k + 1)) / 2 ** n)


def load_results():
    out = {}
    for name, path in CONDITIONS.items():
        summary = json.loads((path / "eval_summary.json").read_text(encoding="utf-8"))
        out[name] = {r["question_id"]: r for r in summary["results"]}
    return out


def accuracy_table(results):
    table = {}
    for name, items in results.items():
        per_type = {}
        for it in items.values():
            t = it["question_type"]
            c, n = per_type.get(t, (0, 0))
            per_type[t] = (c + is_correct(it), n + 1)
        total_c = sum(c for c, _ in per_type.values())
        table[name] = {
            "overall": {"correct": total_c, "n": len(items)},
            "per_type": {t: {"correct": c, "n": n} for t, (c, n) in sorted(per_type.items())},
        }
    return table


def paired(results, a, b, qtype):
    ids = [q for q, it in results[a].items() if qtype is None or it["question_type"] == qtype]
    gains = sum(1 for q in ids if not is_correct(results[a][q]) and is_correct(results[b][q]))
    losses = sum(1 for q in ids if is_correct(results[a][q]) and not is_correct(results[b][q]))
    return {"from": a, "to": b, "type": qtype or "overall", "n": len(ids),
            "gains": gains, "losses": losses, "p": round(mcnemar_exact(gains, losses), 6)}


def ku_items(results, dataset):
    shown = ["Astar", "B0", "B", "score_only", "tags_only"]
    ids = [q for q, it in results["B"].items() if it["question_type"] == "knowledge-update"]
    return [{
        "id": q,
        "question": dataset[q]["question"],
        "ground_truth": str(dataset[q]["answer"]),
        "answers": {c: results[c][q]["generated_answer"] for c in shown},
        "correct": {c: is_correct(results[c][q]) for c in shown},
    } for q in ids]


def case_graph(results, dataset):
    graph = json.loads((RES / "longmemeval_temporal_full" / f"{CASE_ID}_long_term_kb_graph.json")
                       .read_text(encoding="utf-8"))
    nodes = [{
        "id": nid,
        "text": n.get("content", ""),
        "valid_from": n.get("metadata", {}).get("valid_from"),
        "valid_to": n.get("metadata", {}).get("valid_to"),
        "status": n.get("metadata", {}).get("status"),
        "superseded_by": n.get("metadata", {}).get("superseded_by"),
    } for nid, n in graph["nodes"].items()]
    item = dataset[CASE_ID]
    return {
        "id": CASE_ID,
        "question": item["question"],
        "question_date": item.get("question_date"),
        "ground_truth": str(item["answer"]),
        "haystack_dates": item.get("haystack_dates"),
        "nodes": nodes,
        "edges": graph["edges"],
        "answers": {c: results[c][CASE_ID]["generated_answer"] for c in results if CASE_ID in results[c]},
    }


def facts_per_graph():
    counts = []
    for f in (RES / "longmemeval_temporal_full").glob("*_long_term_kb_graph.json"):
        g = json.loads(f.read_text(encoding="utf-8"))
        counts.append(len(g.get("nodes", {})))
    return {"graphs": len(counts), "mean_facts": round(mean(counts), 2), "semantic_top_k": 5}


def empty_blocks():
    """Grafos semânticos vazios da primeira baseline, por bloco de 50 (tabela do R06 §2.1).

    Os grafos semânticos de A não estão mais em results/, então a fonte é a tabela do R06.
    """
    rows = re.findall(r"\|\s*\[(\d+)\s*:\s*(\d+)\]\s*\|\s*\**(\d+)\s*/\s*(\d+)\**\s*\|",
                      R06.read_text(encoding="utf-8"))
    blocks = [{"start": int(a), "end": int(b), "empty": int(e), "n": int(n)} for a, b, e, n in rows]
    assert len(blocks) == 10 and sum(b["empty"] for b in blocks) == 360, blocks
    return {"source": "reports/analysis/R06 §2.1", "blocks": blocks}


def main():
    results = load_results()
    dataset = {d["question_id"]: d for d in json.loads(DATASET.read_text(encoding="utf-8"))}
    data = {
        "generated_from": "src/visualization/build_video_data.py",
        "accuracy": accuracy_table(results),
        "pairs": [paired(results, a, b, t) for a, b, t in PAIRS],
        "ku_items": ku_items(results, dataset),
        "case": case_graph(results, dataset),
        "memory_size": facts_per_graph(),
        "baseline_empty_graphs": empty_blocks(),
        "params": {"lambda": 0.6, "tau_days": 60, "supersede_threshold": 0.35, "supersede_edge_weight": 0.8},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text("// Gerado por src/visualization/build_video_data.py — não editar à mão.\n"
                   "window.VIDEO_DATA = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n",
                   encoding="utf-8")
    print(f"OK: {OUT.relative_to(ROOT)}")
    for p in data["pairs"]:
        print(f"  {p['from']:>6} -> {p['to']:<10} {p['type']:<20} +{p['gains']}/-{p['losses']}  p={p['p']}")
    print("  memória:", data["memory_size"])


if __name__ == "__main__":
    main()
