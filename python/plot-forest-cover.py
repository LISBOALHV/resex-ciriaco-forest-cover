"""
Resex do Ciriaco vs. Cidelandia: forest cover chart (1985-2025).

EN: Reads data/table1-forest-cover.csv (published values) or a CSV exported
    by gee/01-mapbiomas-forest-cover.js and draws the comparison chart.
PT: Le data/table1-forest-cover.csv (valores publicados) ou um CSV exportado
    pelo gee/01-mapbiomas-forest-cover.js e desenha o grafico comparativo.

Usage / Uso:
    pip install pandas matplotlib
    python python/plot-forest-cover.py
"""
from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "table1-forest-cover.csv"
OUT = ROOT / "figures" / "forest-cover-reserve-vs-municipality.png"


def main() -> None:
    df = pd.read_csv(DATA)

    fig, ax = plt.subplots(figsize=(8, 4.5), dpi=150)
    ax.plot(df["year"], df["reserve_forest_pct"], marker="o", lw=2,
            color="#1a7f37", label="Resex do Ciriaco")
    ax.plot(df["year"], df["municipality_forest_pct"], marker="s", lw=2,
            color="#b35806", label="Cidelândia (municipality / município)")

    for _, row in df.iterrows():
        ax.annotate(f"{row.reserve_forest_pct:.1f}",
                    (row.year, row.reserve_forest_pct),
                    textcoords="offset points", xytext=(0, 7),
                    ha="center", fontsize=8)
        ax.annotate(f"{row.municipality_forest_pct:.1f}",
                    (row.year, row.municipality_forest_pct),
                    textcoords="offset points", xytext=(0, -13),
                    ha="center", fontsize=8)

    ax.set_ylim(0, 100)
    ax.set_xlabel("Year / Ano")
    ax.set_ylabel("Forest cover / Cobertura florestal (%)")
    ax.set_title("Forest cover, 1985-2025 (MapBiomas Collection 11)")
    ax.grid(alpha=0.3)
    ax.legend(frameon=False)
    fig.text(0.01, 0.01,
             "Source / Fonte: Lisboa & Pereira (2026), Revista DCS. "
             "DOI 10.54899/dcs.v23i100.250",
             fontsize=7, color="#555555")
    fig.tight_layout(rect=(0, 0.03, 1, 1))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(OUT)
    print(f"Saved / Salvo: {OUT}")


if __name__ == "__main__":
    main()
