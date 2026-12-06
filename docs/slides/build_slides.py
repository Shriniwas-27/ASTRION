"""Generate the ASTRION README slide images (1600x900) with Playwright.

Usage:  python docs/slides/build_slides.py
Output: docs/images/slides/NN-name.jpg
Edit the SLIDES list below to change wording; every number comes from the
checked-in artifacts documented in docs/VERIFICATION_REPORT.md.
"""
import html
import random
from pathlib import Path

from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parents[1] / "images" / "slides"
OUT.mkdir(parents=True, exist_ok=True)
TOTAL = 17

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#04060c;--ink:#e8eef9;--dim:#93a1b8;--blue:#5b8def;--cyan:#7fd1ff;--silver:#c9d4e5;--rose:#e0707f;--line:rgba(142,169,200,.22);--card:rgba(255,255,255,.045)}
body{width:1600px;height:900px;background:radial-gradient(1200px 700px at 85% -10%,#15305c 0%,rgba(21,48,92,0) 60%),radial-gradient(900px 600px at -5% 105%,#101a33 0%,rgba(16,26,51,0) 60%),linear-gradient(180deg,#05070d,#0a0f1d);color:var(--ink);font-family:'Inter',sans-serif;position:relative;overflow:hidden}
.stars{position:absolute;inset:0}
.frame{position:absolute;inset:28px;border:1px solid var(--line);border-radius:26px}
.top{position:absolute;left:70px;right:70px;top:52px;display:flex;justify-content:space-between;font-family:'DejaVu Sans Mono',monospace;font-size:15px;letter-spacing:.22em;color:var(--dim)}
.top b{color:var(--cyan);font-weight:600}
.title{position:absolute;left:70px;top:92px;right:70px}
h1{font-family:'Inter Display','Inter',sans-serif;font-weight:800;font-size:68px;letter-spacing:-.02em;line-height:1.02;background:linear-gradient(90deg,#ffffff,#b9cdf0 70%,#7fa6ee);-webkit-background-clip:text;color:transparent}
.sub{margin-top:12px;font-size:23px;color:var(--dim);font-weight:400;max-width:1250px}
.body{position:absolute;left:70px;right:70px;top:240px;bottom:96px}
.foot{position:absolute;left:70px;right:70px;bottom:50px;display:flex;justify-content:space-between;align-items:center;font-size:14px;color:var(--dim);letter-spacing:.12em;font-family:'DejaVu Sans Mono',monospace}
.dots{display:flex;gap:8px}.dots i{width:22px;height:4px;border-radius:2px;background:rgba(147,161,184,.28)}.dots i.on{background:var(--blue);width:46px}
.grid{display:grid;gap:18px;height:100%}
.card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px 24px;position:relative;overflow:hidden}
.card h3{font-size:26px;font-weight:700;margin-bottom:8px;color:#fff}
.card p{font-size:20px;line-height:1.42;color:#b5c1d6}
.card .k{font-family:'DejaVu Sans Mono',monospace;font-size:15px;color:var(--cyan);letter-spacing:.16em;margin-bottom:10px;display:block}
.card.bad{border-color:rgba(224,112,127,.45);background:rgba(224,112,127,.06)}
.card.bad .k{color:var(--rose)}
.card.glow{border-color:rgba(91,141,239,.55);background:linear-gradient(160deg,rgba(91,141,239,.16),rgba(91,141,239,.03))}
.stat{display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.stat .n{font-family:'Inter Display';font-weight:800;font-size:60px;letter-spacing:-.02em;color:#fff;line-height:1}
.stat .l{margin-top:10px;font-size:15px;letter-spacing:.16em;color:var(--dim);font-family:'DejaVu Sans Mono',monospace;text-transform:uppercase}
.chip{background:rgba(91,141,239,.12);border:1px solid rgba(91,141,239,.5);border-radius:14px;padding:16px 18px;font-size:19px;font-weight:600;text-align:center;color:#eaf1ff;flex:1;min-height:84px;display:flex;flex-direction:column;justify-content:center;gap:4px}
.chip small{font-size:14px;font-weight:400;color:var(--dim)}
.chip.dim{background:rgba(255,255,255,.04);border-color:var(--line)}
.chip.bad{background:rgba(224,112,127,.1);border-color:rgba(224,112,127,.5)}
.arrow{color:var(--blue);font-size:26px;align-self:center;padding:0 2px}
.row{display:flex;gap:6px;align-items:stretch}
.tag{display:inline-block;font-family:'DejaVu Sans Mono',monospace;font-size:13px;letter-spacing:.14em;padding:4px 10px;border-radius:999px;border:1px solid var(--line);color:var(--dim)}
.tag.live{color:#7fe3b0;border-color:rgba(127,227,176,.5)}
.tag.hist{color:#e9c27a;border-color:rgba(233,194,122,.5)}
.tag.loc{color:var(--cyan);border-color:rgba(127,209,255,.5)}
.mono{font-family:'DejaVu Sans Mono',monospace}
.pill{font-family:'DejaVu Sans Mono',monospace;font-size:15px;font-weight:700;padding:5px 12px;border-radius:8px;min-width:68px;text-align:center}
.get{background:rgba(91,141,239,.18);color:#9fc0ff}.post{background:rgba(127,227,176,.16);color:#7fe3b0}
.bar{height:20px;border-radius:6px;background:linear-gradient(90deg,#3b6fd6,#7fd1ff)}
.bar.bad{background:linear-gradient(90deg,#b04257,#e0707f)}
.bar.dim{background:linear-gradient(90deg,#334061,#5b6c91)}
.note{position:absolute;left:0;right:0;bottom:0;border:1px solid var(--line);border-radius:14px;padding:14px 20px;font-size:17px;color:#b5c1d6;background:rgba(255,255,255,.03)}
.note b{color:#fff}
.hl{color:var(--cyan)}
ul.l{list-style:none}ul.l li{font-size:21px;line-height:1.35;color:#b5c1d6;padding:5px 0 5px 20px;position:relative}ul.l li:before{content:'';position:absolute;left:0;top:17px;width:8px;height:8px;border-radius:50%;background:var(--blue)}
"""


def stars(seed=7, n=170):
    r = random.Random(seed)
    s = "".join(
        f'<circle cx="{r.uniform(0,1600):.0f}" cy="{r.uniform(0,900):.0f}" r="{r.choice([.6,.8,1,1.3,1.8]):.1f}" fill="#fff" opacity="{r.uniform(.15,.8):.2f}"/>'
        for _ in range(n)
    )
    return f'<svg class="stars" viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg">{s}</svg>'


def e(t):
    return html.escape(t, quote=False)


def page(num, label, title, sub, body):
    dots = "".join(f'<i class="{"on" if i + 1 == num else ""}"></i>' for i in range(TOTAL))
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
{stars(num + 3)}<div class="frame"></div>
<div class="top"><span>ASTRION &nbsp;·&nbsp; <b>{e(label)}</b></span><span>{num:02d} / {TOTAL}</span></div>
<div class="title"><h1>{title}</h1><div class="sub">{sub}</div></div>
<div class="body">{body}</div>
<div class="foot"><span>LEAKAGE-AWARE · CALIBRATED · EXPLAINABLE</span><div class="dots">{dots}</div><span>DATASET LABEL, NOT IMPACT RISK</span></div>
</body></html>"""


def card(title, text, k="", cls=""):
    kk = f'<span class="k">{k}</span>' if k else ""
    return f'<div class="card {cls}">{kk}<h3>{title}</h3><p>{text}</p></div>'


def stat(n, l):
    return f'<div class="card stat"><div class="n">{n}</div><div class="l">{l}</div></div>'


def chips(items):
    out = []
    for i, it in enumerate(items):
        t, s, c = (it + ("", ""))[:3] if isinstance(it, tuple) else (it, "", "")
        sm = f"<small>{s}</small>" if s else ""
        out.append(f'<div class="chip {c}">{t}{sm}</div>')
        if i < len(items) - 1:
            out.append('<div class="arrow">&#10140;</div>')
    return f'<div class="row">{"".join(out)}</div>'


def bars(rows, maxv=1.0, width=430):
    out = []
    for lab, v, cls in rows:
        w = max(4, int(width * v / maxv))
        out.append(
            f'<div style="display:flex;align-items:center;gap:12px;margin:9px 0"><div class="mono" style="width:110px;font-size:15px;color:#b5c1d6">{lab}</div>'
            f'<div class="bar {cls}" style="width:{w}px"></div><div class="mono" style="font-size:16px;color:#fff">{v:.3f}</div></div>'
        )
    return "".join(out)


S = []

# 00 cover ------------------------------------------------------------
cover_svg = """<svg viewBox="0 0 700 700" width="620" height="620" xmlns="http://www.w3.org/2000/svg">
<defs><radialGradient id="g" cx="38%" cy="35%"><stop offset="0" stop-color="#8d98ad"/><stop offset=".55" stop-color="#4a5368"/><stop offset="1" stop-color="#1c2232"/></radialGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#5b8def" stop-opacity=".45"/><stop offset="1" stop-color="#5b8def" stop-opacity="0"/></radialGradient></defs>
<circle cx="350" cy="350" r="330" fill="url(#glow)"/>
<g fill="none" stroke="#7fa6ee" stroke-opacity=".55" stroke-width="1.6">
<ellipse cx="350" cy="350" rx="320" ry="120" transform="rotate(-24 350 350)"/>
<ellipse cx="350" cy="350" rx="270" ry="190" transform="rotate(18 350 350)" stroke-opacity=".35"/>
<ellipse cx="350" cy="350" rx="215" ry="95" transform="rotate(62 350 350)" stroke-opacity=".3" stroke-dasharray="6 8"/></g>
<circle cx="350" cy="350" r="92" fill="url(#g)"/>
<g fill="#2b3348" opacity=".85"><circle cx="318" cy="318" r="17"/><circle cx="392" cy="372" r="22"/><circle cx="330" cy="398" r="11"/><circle cx="378" cy="312" r="9"/></g>
<circle cx="609" cy="236" r="9" fill="#7fd1ff"/><circle cx="118" cy="400" r="6" fill="#c9d4e5"/><circle cx="470" cy="520" r="5" fill="#5b8def"/>
</svg>"""
cover_body = f"""
<div style="position:absolute;right:30px;top:60px">{cover_svg}</div>
<div style="position:absolute;left:84px;top:150px;width:900px">
<div class="mono" style="color:var(--cyan);letter-spacing:.3em;font-size:17px">NEAR-EARTH OBJECT RESEARCH PROTOTYPE</div>
<div style="font-family:'Inter Display';font-weight:800;font-size:170px;letter-spacing:.02em;line-height:1;margin-top:14px;background:linear-gradient(90deg,#fff,#b9cdf0 60%,#6f9bea);-webkit-background-clip:text;color:transparent">ASTRION</div>
<div style="font-size:30px;line-height:1.35;color:var(--silver);margin-top:22px;max-width:820px">Physics-informed, leakage-aware and explainable machine learning for generalizable NEO hazard classification</div>
<div style="display:flex;gap:14px;margin-top:34px"><span class="tag" style="font-size:15px;padding:8px 16px">V1.1 · LOCAL BUILD</span><span class="tag" style="font-size:15px;padding:8px 16px">REACT 19 · FASTAPI · SQLITE</span><span class="tag" style="font-size:15px;padding:8px 16px">12-MEMBER XGBOOST · PLATT · TREESHAP</span></div>
</div>
<div style="position:absolute;left:84px;bottom:70px;display:flex;gap:18px">
<div class="card stat" style="width:240px;padding:16px"><div class="n" style="font-size:44px">90,836</div><div class="l">observations</div></div>
<div class="card stat" style="width:240px;padding:16px"><div class="n" style="font-size:44px">27,423</div><div class="l">asteroids</div></div>
<div class="card stat" style="width:240px;padding:16px"><div class="n" style="font-size:44px">12</div><div class="l">ensemble members</div></div>
<div class="card stat" style="width:240px;padding:16px"><div class="n" style="font-size:44px">8</div><div class="l">live features</div></div></div>"""
S.append(("00-cover", 0, "OPENING", "", "", cover_body))

# 01 -------------------------------------------------------------------
S.append(("01-overview", 1, "PROJECT OVERVIEW", "Meet ASTRION",
          "A research system that studies how well a model can reproduce a NEO hazard label &mdash; and why headline scores can mislead.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 150px">
{card('Offline research pipeline','Audits the dataset, builds five feature configurations (A&ndash;E) and compares four model families under asteroid-aware validation.','01 · RESEARCH','glow')}
{card('Serving API','FastAPI + SQLite serves <b>one</b> fixed, calibrated 12-member XGBoost ensemble. Missing features are rejected, never imputed.','02 · SERVE','glow')}
{card('Research dashboard','React 19 + TypeScript. Nine pages: search, classify, explain, uncertainty, orbital parameters and historical evaluation.','03 · EXPLORE','glow')}
<div class="card stat"><div class="n">10/10</div><div class="l">seeds where random split beats group split</div></div>
<div class="card stat"><div class="n">0</div><div class="l">identifiers used as model features</div></div>
<div class="card stat"><div class="n">0.5</div><div class="l">fixed threshold on calibrated score</div></div></div>"""))

# 02 -------------------------------------------------------------------
S.append(("02-problem", 2, "THE CHALLENGE", "The Problem",
          "A high score on a hazard label can come from the way you split and feed the data &mdash; not from real generalisation.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr 118px">
{card('Repeated observations','90,836 rows describe only <b>27,423</b> asteroids. A random split puts the same asteroid in train and test.','01 · LEAKAGE','bad')}
{card('Label-definition leakage','The PHA rule uses MOID and H. Feeding them lets a model re-derive the rule. Diameter is H-derived.','02 · LEAKAGE','bad')}
{card('Class imbalance','Only 9.73% of rows (7.92% of asteroids) are hazardous. Accuracy alone is a poor yardstick.','03 · BALANCE')}
{card('Uncalibrated scores','Raw model scores are not probabilities of the label. Calibration has to be measured.','04 · TRUST')}
{card('Model instability','A single model gives no hint of how much its answer would move.','05 · TRUST')}
{card('Explainability gap','Users need to see which inputs drove a score &mdash; and what it does not mean.','06 · CLARITY')}
<div class="card glow" style="grid-column:1/4;display:flex;align-items:center"><p style="font-size:21px;color:#e8eef9"><b class="hl">Core question &mdash;</b> how can a NEO hazard label be classified at the asteroid level, with leakage controlled, scores calibrated and explained, and without being mistaken for an impact-risk estimate?</p></div></div>"""))

# 03 -------------------------------------------------------------------
S.append(("03-solution", 3, "THE ANSWER", "The Solution",
          "One pipeline from raw CSV to an explained, calibrated label score &mdash; every stage hands a defined artifact to the next.",
          f"""<div style="display:flex;flex-direction:column;gap:20px;height:100%">
<div><div class="mono" style="color:var(--cyan);letter-spacing:.22em;font-size:15px;margin-bottom:10px">OFFLINE &nbsp;·&nbsp; RUNS ONCE, PRODUCES ARTIFACTS</div>
{chips([('neo.csv','90,836 rows','dim'),('SQLite','7 tables','dim'),('Profile + clean','validate target'),('Features A–E','5 configs'),('Group-aware split','by asteroid ID'),('4 model families','LR · RF · XGB · LGBM')])}</div>
<div><div class="mono" style="color:var(--cyan);letter-spacing:.22em;font-size:15px;margin-bottom:10px">LIVE &nbsp;·&nbsp; SERVED BY THE API</div>
{chips([('12 XGBoost members','bootstrap ensemble'),('Platt calibration','logit of mean score'),('Entropy + spread','uncertainty'),('Threshold 0.5','class label'),('TreeSHAP','member 00'),('React dashboard','9 pages','dim')])}</div>
<div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:auto;height:170px">
{card('Leakage controls','Group splits, 10-seed experiment, H / MOID / diameter ablations.')}
{card('Calibrated','Platt scaling cut ECE from 0.207 to 0.020 on the test partition.')}
{card('Explainable','Per-observation TreeSHAP with an additivity check.')}</div></div>"""))

# 04 -------------------------------------------------------------------
S.append(("04-journey", 4, "LIVE CLASSIFICATION JOURNEY", "From Asteroid to Answer",
          "What happens when you press <b class='hl'>Classify</b> in the dashboard.",
          f"""<div style="display:flex;flex-direction:column;gap:22px;height:100%">
{chips([('1 · Select','asteroid ID'),('2 · Validate','positive ID, fixed model'),('3 · Build 8 features','else 422, no imputation','bad'),('4 · 12 members','mean per asteroid'),('5 · Platt','calibrated p'),('6 · Entropy + spread','uncertainty'),('7 · p ≥ 0.5','Hazardous / Non-Hazardous')])}
<div class="grid" style="grid-template-columns:1fr 1fr;flex:1">
{card('What the output means','A calibrated estimate of how likely the <b>dataset&rsquo;s hazardous label</b> is for this asteroid, given eight orbital and observation inputs.','MEANS','glow')}
{card('What it does not mean','Not an impact or collision probability. No trajectory is used. Entropy and spread are not confidence intervals. SHAP explains one member, not the ensemble.','DOES NOT MEAN','bad')}</div></div>"""))

# 05 -------------------------------------------------------------------
S.append(("05-data", 5, "DATA FOUNDATION", "The Data",
          "NASA NEO catalogue records (source and licence to be confirmed) enriched with JPL SBDB orbital elements.",
          f"""<div class="grid" style="grid-template-columns:repeat(6,1fr);grid-template-rows:150px 1fr;">
{stat('90,836','rows')}{stat('27,423','unique asteroids')}{stat('15,902','repeated IDs')}{stat('9.73%','hazardous rows')}{stat('7.92%','hazardous asteroids')}{stat('0 / 0','missing / duplicate')}
<div class="card glow" style="grid-column:1/3"><span class="k">8 LIVE MODEL INPUTS</span><ul class="l"><li>relative_velocity</li><li>miss_distance</li><li>eccentricity · inclination</li><li>semi_major_axis</li><li>perihelion_distance</li><li>orbital_period</li><li>velocity_distance (derived)</li></ul></div>
<div class="card bad" style="grid-column:3/5"><span class="k">NEVER MODEL INPUTS</span><ul class="l"><li><b>id, name</b> &mdash; grouping and display only</li><li><b>H</b> and <b>MOID</b> &mdash; define the PHA label</li><li><b>diameter</b> &mdash; derived from H</li><li>orbit epoch, source &mdash; provenance</li></ul></div>
<div class="card" style="grid-column:5/7"><span class="k">ORBITAL ENRICHMENT</span><ul class="l"><li>SBDB orbits for <b>5,521</b> of 27,423 asteroids</li><li>Matched cohort: 36,326 rows</li><li>Missing orbits stay NULL</li><li>No imputation, ever</li></ul></div></div>"""))

# 06 -------------------------------------------------------------------
S.append(("06-ml-engine", 6, "MODEL DEVELOPMENT", "The ML Engine",
          "Five feature configurations, four model families, a 12-member XGBoost ensemble, Platt calibration.",
          f"""<div class="grid" style="grid-template-columns:1.05fr 1fr 1fr;grid-template-rows:1fr 70px">
<div class="card"><span class="k">FEATURE CONFIGS</span>
<div class="row" style="flex-direction:column;gap:10px;margin-top:6px;height:calc(100% - 40px)">
<div class="chip dim" style="min-height:56px;flex-direction:row;justify-content:space-between"><span>A &nbsp;baseline physical</span><small>4</small></div>
<div class="chip bad" style="min-height:56px;flex-direction:row;justify-content:space-between"><span>B &nbsp;+ orbit + MOID</span><small>leaky</small></div>
<div class="chip bad" style="min-height:56px;flex-direction:row;justify-content:space-between"><span>C &nbsp;+ H</span><small>leaky</small></div>
<div class="chip" style="min-height:56px;flex-direction:row;justify-content:space-between"><span>D &nbsp;orbit, no H / MOID</span><small>9</small></div>
<div class="chip" style="min-height:56px;flex-direction:row;justify-content:space-between"><span>E &nbsp;D + derived</span><small>13</small></div></div></div>
<div class="card"><span class="k">GROUP SPLIT vs RANDOM SPLIT</span><p style="margin-bottom:8px">PR-AUC, Config A, mean of 10 seeds</p>
{bars([('group',0.4894,''),('random',0.5426,'bad')],0.6,300)}
<p style="margin-top:14px">Random beat group in <b>10 / 10</b> seeds &mdash; an optimistic bias.</p>
<span class="k" style="margin-top:22px">SERVING ENSEMBLE</span><p>12 XGBoost members &rarr; mean per asteroid &rarr; Platt &rarr; 0.5</p></div>
<div class="card"><span class="k">PLATT CALIBRATION (TEST)</span><p style="margin-bottom:6px">Lower is better</p>
<div class="mono" style="font-size:15px;color:#b5c1d6;margin-top:10px">ECE</div>{bars([('raw',0.2067,'bad'),('Platt',0.0198,'')],0.25,250)}
<div class="mono" style="font-size:15px;color:#b5c1d6;margin-top:14px">Brier score</div>{bars([('raw',0.1668,'bad'),('Platt',0.0981,'')],0.25,250)}
<p style="margin-top:14px">Ranking unchanged: PR-AUC 0.389, ROC-AUC 0.792.</p></div>
<div class="note" style="position:static;grid-column:1/4"><b>Caveat:</b> calibration was checked on one fixed partition with a single XGBoost model, not the 12-member serving ensemble.</div></div>"""))

# 07 -------------------------------------------------------------------
S.append(("07-architecture", 7, "SYSTEM BLUEPRINT", "Under the Hood",
          "Three layers, one fixed model.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 120px">
<div class="card"><span class="k">LAYER 1 · OFFLINE RESEARCH</span><ul class="l"><li>neo.csv &rarr; profile &rarr; clean</li><li>Features A&ndash;E</li><li>Asteroid group split</li><li>LR · RF · XGB · LightGBM</li><li>Leakage, ablation, calibration, SHAP</li><li>Artifacts: joblib · JSON · CSV · SHA-256</li></ul></div>
<div class="card"><span class="k">LAYER 2 · APPLICATION</span><ul class="l"><li>React 19 + TypeScript</li><li>Vite 6 + Tailwind CSS 4</li><li>Uvicorn + FastAPI</li><li>Pydantic validation, CORS, typed errors</li><li>8 REST routes incl. historical evaluation</li></ul></div>
<div class="card"><span class="k">LAYER 3 · DATA + ML</span><ul class="l"><li>SQLite · 7 tables</li><li>12 XGBoost bootstrap members</li><li>Mean &rarr; Platt &rarr; threshold 0.5</li><li>Entropy + ensemble spread</li><li>TreeSHAP on member 00</li></ul></div>
<div style="grid-column:1/4">{chips([('Browser','React UI','dim'),('Uvicorn + FastAPI','validate · route'),('SQLite','observations + orbit','dim'),('12-member ensemble','+ Platt + 0.5'),('JSON response','class · score · entropy')])}</div></div>"""))

# 08 -------------------------------------------------------------------
def tile(n, v):
    return f'<div class="chip dim" style="min-height:70px;flex:none;align-items:flex-start;text-align:left">{n}<small>{v}</small></div>'


def group(title, items):
    return f'<div class="card"><span class="k">{title}</span><div style="display:grid;gap:10px;margin-top:4px">{"".join(tile(a,b) for a,b in items)}</div></div>'


S.append(("08-stack", 8, "TECHNOLOGY STACK", "Tech Stack",
          "Versions from <span class='mono'>requirements-integration.txt</span> and <span class='mono'>package.json</span>.",
          f"""<div class="grid" style="grid-template-columns:repeat(4,1fr)">
{group('FRONTEND',[('React 19','UI'),('TypeScript 5.8','typed contracts'),('Vite 6','dev + build'),('Tailwind CSS 4','styling')])}
{group('BACKEND',[('Python 3.12','runtime'),('FastAPI 0.128.2','REST API'),('Uvicorn 0.48.0','ASGI server'),('Pydantic 2.13.5','validation')])}
{group('DATA + ML',[('SQLite','catalogue + orbits'),('XGBoost 3.1.3','live ensemble'),('scikit-learn 1.8.0','metrics · splits · Platt'),('pandas 2.2.3 · NumPy 2.3.5','processing')])}
{group('EXPLAIN + TEST',[('SHAP 0.50.0','TreeSHAP'),('imbalanced-learn 0.14.1','SMOTE · pipelines'),('Vitest · pytest','tests'),('Jupyter','research notebooks')])}</div>"""))

# 09 -------------------------------------------------------------------
def page_tile(n, t, d, tag, cls):
    return f'<div class="card"><span class="k">{n:02d}</span><h3 style="font-size:21px">{t}</h3><p style="font-size:16px;margin-bottom:10px">{d}</p><span class="tag {cls}">{tag}</span></div>'


S.append(("09-dashboard", 9, "PRODUCT EXPERIENCE", "The Dashboard",
          "Nine pages. Live results and saved research results are kept visibly separate.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr)">
{page_tile(1,'Overview','Summary, dataset, backend status','LIVE + LOCAL','live')}
{page_tile(2,'Asteroid Search','Local CSV and backend catalogue','LOCAL + LIVE','loc')}
{page_tile(3,'Asteroid Information','Stored observations and attributes','LIVE','live')}
{page_tile(4,'Hazard Classification','Class, calibrated score, threshold','LIVE','live')}
{page_tile(5,'Explainable AI','TreeSHAP for member 00','LIVE','live')}
{page_tile(6,'Model Performance','A/D/E &times; 4 models, ROC/PR, ablations','HISTORICAL','hist')}
{page_tile(7,'Orbital Parameters','Stored values, not a simulator','LIVE','live')}
{page_tile(8,'Uncertainty Analysis','Entropy and 12-member spread','LIVE','live')}
{page_tile(9,'Sources &amp; About','Provenance, scope, team','LOCAL','loc')}</div>"""))

# 10 -------------------------------------------------------------------
def api_row(m, r, d):
    return f'<div class="card" style="display:flex;align-items:center;gap:18px;padding:12px 20px"><span class="pill {m.lower()}">{m}</span><span class="mono" style="font-size:17px;color:#fff;flex:1">{r}</span><span style="font-size:16px;color:var(--dim)">{d}</span></div>'


S.append(("10-api", 10, "API REFERENCE", "API Reference",
          "FastAPI at <span class='mono'>http://127.0.0.1:8001</span> &middot; interactive docs at <span class='mono'>/docs</span> &middot; no root route.",
          f"""<div style="display:grid;gap:10px;height:100%;align-content:start">
{api_row('GET','/health','service · model · calibrator · DB')}
{api_row('GET','/api/v1/dataset/stats','SQLite counts')}
{api_row('GET','/api/v1/models/active','live model identity')}
{api_row('GET','/api/v1/asteroids/{id}','asteroid, observations, orbit')}
{api_row('GET','/api/v1/asteroids/{id}/orbit','stored orbital parameters')}
{api_row('POST','/api/v1/classifications','run the calibrated ensemble')}
{api_row('GET','/api/v1/asteroids/{id}/observations/{record_id}/shap','TreeSHAP · member 00')}
{api_row('GET','/api/v1/evaluation/matched-cohort','validated historical results')}
<div class="note" style="position:static;margin-top:8px"><b>Errors are explicit:</b> 404 not_found · 422 missing_features / unsupported_model · 503 evaluation artifacts invalid. The SHAP path segment is named <span class="mono">source_row_index</span> in code but matches the SQLite <span class="mono">record_id</span>.</div></div>"""))

# 11 -------------------------------------------------------------------
def tbl(n, cols, cls=""):
    return f'<div class="card {cls}" style="padding:16px 20px"><h3 class="mono" style="font-size:19px;color:var(--cyan)">{n}</h3><p style="font-size:15px">{cols}</p></div>'


S.append(("11-database", 11, "DATA STORAGE", "Database",
          "SQLite &middot; <span class='mono'>backend/database/astrion.db</span> &middot; foreign keys on, parameterised SQL, no silent imputation.",
          f"""<div class="grid" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr 80px">
{tbl('asteroids','asteroid_id (PK) · asteroid_name','glow')}
{tbl('asteroid_records','record_id (PK) · asteroid_id (FK) · diameter · velocity · miss_distance · H · label','glow')}
{tbl('orbital_parameters','asteroid_id (PK/FK) · moid · e · i · a · q · period · epoch · source')}
{tbl('close_approach_records','asteroid_id (FK) · date · distance · velocity · reference body')}
{tbl('model_metadata','model_id (PK) · name · version · config · artifact path')}
{tbl('prediction_records','asteroid_id · model_id (FK) · class · probability · timestamp')}
{tbl('api_log','(api, asteroid_id) PK · status · retrieved_at')}
<div class="card stat"><div class="n" style="font-size:44px">7</div><div class="l">tables</div></div>
<div style="grid-column:1/5" class="card mono" style="font-size:16px"><p class="mono" style="font-size:16px;color:#b5c1d6">asteroids 1&mdash;&lt; asteroid_records · 1&mdash;0..1 orbital_parameters · 1&mdash;&lt; close_approach_records · model_metadata 1&mdash;&lt; prediction_records</p></div></div>"""))

# 12 -------------------------------------------------------------------
S.append(("12-results", 12, "RESEARCH RESULTS", "Results and Validation",
          "Three result families on different cohorts. None of them is the live 12-member model&rsquo;s score.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 74px">
<div class="card"><span class="k">LEAKAGE INFLATES SCORES</span><p style="margin-bottom:8px">XGBoost test PR-AUC, group split</p>
{bars([('A',0.479,'dim'),('D',0.689,''),('E',0.682,''),('B +MOID',0.998,'bad'),('C +MOID+H',0.998,'bad')],1.0,230)}
<p style="margin-top:12px">B and C reproduce the PHA rule; D and E are leakage-controlled.</p></div>
<div class="card"><span class="k">DIAMETER CARRIES THE SIGNAL</span><p style="margin-bottom:8px">Average precision, matched cohort</p>
{bars([('XGB  D',0.6924,''),('no diam.',0.2940,'bad'),('LGBM E',0.7242,''),('no diam.',0.3231,'bad')],0.8,230)}
<p style="margin-top:12px">Removing diameter and derived columns drops AP by more than half.</p></div>
<div class="card"><span class="k">MATCHED COHORT</span>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:6px">
<div><div class="mono" style="font-size:30px;color:#fff;font-weight:700">36,326</div><div class="mono" style="font-size:13px;color:var(--dim)">ROWS · 5,521 ASTEROIDS</div></div>
<div><div class="mono" style="font-size:30px;color:#fff;font-weight:700">7,265</div><div class="mono" style="font-size:13px;color:var(--dim)">TEST ROWS · 1,103 ASTEROIDS</div></div>
<div><div class="mono" style="font-size:30px;color:#fff;font-weight:700">12 + 8</div><div class="mono" style="font-size:13px;color:var(--dim)">STANDARD + ABLATION RUNS</div></div>
<div><div class="mono" style="font-size:30px;color:#fff;font-weight:700">0.9405</div><div class="mono" style="font-size:13px;color:var(--dim)">BEST ROC-AUC · LGBM E</div></div></div></div>
<div class="note" style="position:static;grid-column:1/4"><b>Not validated yet:</b> the exact 12-member serving ensemble has no held-out evaluation; no external or temporal validation; calibration checked on one partition.</div></div>"""))

# 13 -------------------------------------------------------------------
S.append(("13-repo-map", 13, "REPOSITORY MAP", "Repo Map",
          "Where things live. The runtime database and raw CSV are intentionally not in Git.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 76px">
<div class="card"><span class="k">backend/</span><ul class="l"><li><b>astrion_api/main.py</b> &mdash; FastAPI app</li><li><b>src/</b> &mdash; data, features, training, DB</li><li><b>models_calibrated/</b> &mdash; 12 members + Platt</li><li><b>results/</b> &mdash; metrics, reports, evaluation</li><li><b>notebooks/ · scripts/ · tests/</b></li></ul></div>
<div class="card"><span class="k">frontend/</span><ul class="l"><li><b>src/pages/</b> &mdash; nine pages</li><li><b>src/services/</b> &mdash; typed API client</li><li><b>src/types/</b> &mdash; wire types</li><li><b>src/components/</b></li><li>Vite 6 · Tailwind 4 · Vitest</li></ul></div>
<div class="card"><span class="k">docs/</span><ul class="l"><li><b>images/</b> &mdash; diagrams and slides</li><li><b>VERIFICATION_REPORT.md</b></li><li><b>slides/build_slides.py</b></li></ul></div>
<div class="note" style="position:static;grid-column:1/4"><b>Not in Git:</b> <span class="mono">backend/database/astrion.db</span> and <span class="mono">backend/data/raw/neo.csv</span></div></div>"""))

# 14 -------------------------------------------------------------------
S.append(("14-run", 14, "RUN ASTRION LOCALLY", "Run It Locally",
          "Four steps. The API will not start without the populated database.",
          f"""<div class="grid" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 80px">
{card('Get the tools','Python <b>3.12</b>, Node.js + npm, Git. Clone the repository.','STEP 1','glow')}
{card('Add the database','Place <span class="mono">astrion.db</span> from the research bundle at <span class="mono">backend/database/</span>.','STEP 2','bad')}
{card('Start the API','<span class="mono" style="font-size:15px">pip install -r requirements-integration.txt</span><br><br><span class="mono" style="font-size:15px">uvicorn astrion_api.main:app --port 8001</span>','STEP 3','glow')}
{card('Start the UI','<span class="mono" style="font-size:15px">npm ci</span><br><span class="mono" style="font-size:15px">npm run dev</span><br><br>Open <span class="mono" style="font-size:15px">localhost:5173</span>','STEP 4','glow')}
<div class="note" style="position:static;grid-column:1/5"><b>Check:</b> <span class="mono">127.0.0.1:8001/health</span> should report model_loaded, calibrator_loaded and database_available all true. Loopback only &mdash; no authentication.</div></div>"""))

# 15 -------------------------------------------------------------------
S.append(("15-roadmap", 15, "LIMITATIONS & ROADMAP", "Limits and Roadmap",
          "What works today, what is known to be missing, and what comes next.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr)">
<div class="card glow"><span class="k">WORKS TODAY</span><ul class="l"><li>Dataset audit and 5 feature configs</li><li>4-model group-aware comparison</li><li>Leakage, ablation, calibration studies</li><li>Local API serving the 12-member ensemble</li><li>TreeSHAP for member 00</li><li>Nine-page dashboard</li></ul></div>
<div class="card bad"><span class="k">KNOWN LIMITS</span><ul class="l"><li>Dataset label, not physical risk</li><li>Orbit coverage: 5,521 of 27,423</li><li>Serving ensemble not evaluated alone</li><li>Calibration on one partition</li><li>No trajectory, no live CAD / ESA</li><li>DB not in Git; local only; no CI</li></ul></div>
<div class="card"><span class="k">NEXT</span><ul class="l"><li>Multi-fold validation with intervals</li><li>Evaluate the exact serving artifact</li><li>External temporal validation</li><li>Cost-based threshold analysis</li><li>Historical calibration panels in UI</li><li>Ensemble-level explainability</li></ul></div></div>"""))

# 16 -------------------------------------------------------------------
S.append(("16-why-it-matters", 16, "RESEARCH VALUE", "Why It Matters",
          "A worked example of evaluating and presenting a hazard-label classifier honestly.",
          f"""<div class="grid" style="grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 120px">
{card('Honest evaluation','Asteroid-level splits instead of row splits.','01')}
{card('Leakage made visible','H, MOID and diameter pathways measured, not assumed.','02')}
{card('Calibrated + explained','Before/after metrics, entropy, spread, SHAP.','03')}
{card('Traceable','Provenance-hashed result artifacts behind every chart.','04')}
<div class="card bad" style="grid-column:1/5;display:flex;align-items:center"><p style="font-size:20px;color:#f4d6dd"><b>Responsible use.</b> A &ldquo;potentially hazardous&rdquo; flag means an object merits monitoring &mdash; not that it will impact Earth. ASTRION is for study and method development, not planetary defence.</p></div></div>"""))

# 17 -------------------------------------------------------------------
def person(n, r):
    return f'<div class="card glow" style="display:flex;flex-direction:column;justify-content:center"><div style="font-family:\'Inter Display\';font-size:30px;font-weight:700;color:#fff;margin-bottom:10px">{n}</div><p>{r}</p></div>'


S.append(("17-team", 17, "PEOPLE", "Team",
          "As recorded in the project&rsquo;s own metadata.",
          f"""<div class="grid" style="grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 90px">
{person('Nirjala Sharma','Backend, database, NASA/JPL data integration and core ML implementation.')}
{person('Sejal Jadhav','Frontend and UI development.')}
{person('Shriniwas Ramesh Natekar','Dataset audit, leakage-aware evaluation, validation, calibration, uncertainty and explainability research.')}
<div class="card" style="grid-column:1/4;display:flex;align-items:center;justify-content:space-between"><p style="font-size:21px"><b style="color:#fff">Project guide</b> &nbsp; Mr. Sameer P. Jadhav</p><p class="mono" style="font-size:15px">NASA/JPL SBDB · CAD · CNEOS</p></div></div>"""))


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={"width": 1600, "height": 900}, device_scale_factor=1.5)
        for name, num, label, title, sub, body in S:
            if num == 0:
                doc = page(num or 0, label, title, sub, body).replace(f'<div class="title"><h1>{title}</h1><div class="sub">{sub}</div></div>', "")
                doc = doc.replace("00 / 17", "").replace('<div class="body">', '<div class="body" style="top:0;bottom:0;left:0;right:0">').replace('<div class="foot">', '<div class="foot" style="display:none">')
            else:
                doc = page(num, label, title, sub, body)
            pg.set_content(doc, wait_until="load")
            pg.screenshot(path=str(OUT / f"{name}.jpg"), type="jpeg", quality=90)
            print("wrote", name)
        b.close()


if __name__ == "__main__":
    main()
