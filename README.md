<div align="center">

<img src="./assets/hero.svg" alt="Credit Ledger — Credit Risk Assessment using SHAP" width="100%" />

<br />

<p>
  <a href="https://credit-risk-assistant.onrender.com/">
    <img src="https://img.shields.io/badge/Live%20Demo-Open%20App-ea580c?style=for-the-badge&logo=render&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://credit-risk-assistant.onrender.com/docs">
    <img src="https://img.shields.io/badge/API%20Docs-Swagger%20UI-2563eb?style=for-the-badge&logo=fastapi&logoColor=white" alt="Swagger API Docs" />
  </a>
</p>

<p>
  <img src="https://img.shields.io/badge/Python-3.10-2563eb?style=flat-square&logo=python&logoColor=white" alt="Python 3.10" />
  <img src="https://img.shields.io/badge/XGBoost-2.1.4-ea580c?style=flat-square&logo=xgboost&logoColor=white" alt="XGBoost 2.1.4" />
  <img src="https://img.shields.io/badge/scikit--learn-1.7.2-1d4ed8?style=flat-square&logo=scikitlearn&logoColor=white" alt="scikit-learn 1.7.2" />
  <img src="https://img.shields.io/badge/SHAP-0.49.1-f97316?style=flat-square" alt="SHAP 0.49.1" />
  <img src="https://img.shields.io/badge/FastAPI-Serving-0f172a?style=flat-square&logo=fastapi&logoColor=60a5fa" alt="FastAPI" />
</p>

<p>
  <a href="https://credit-risk-assistant.onrender.com/">Live Demo</a> &nbsp;&bull;&nbsp;
  <a href="#overview">Overview</a> &nbsp;&bull;&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;&bull;&nbsp;
  <a href="#model-performance">Performance</a> &nbsp;&bull;&nbsp;
  <a href="#quick-start">Quick Start</a> &nbsp;&bull;&nbsp;
  <a href="#api-reference">API</a> &nbsp;&bull;&nbsp;
  <a href="#deployment">Deployment</a>
</p>

</div>

---

## Overview

**Credit Ledger** is an end-to-end credit risk assessment project that predicts loan default probability from borrower and loan characteristics using a calibrated **XGBoost** pipeline, **SHAP** model explanations, and a dark-mode **FastAPI** web application.

| Layer | Highlights |
| :--- | :--- |
| **Machine Learning** | Data validation, class imbalance handling, 5-fold stratified CV, `RandomizedSearchCV` tuning (150 candidates × 5 folds), sigmoid calibration (`CalibratedClassifierCV`) |
| **Explainability** | Global (`shap.summary_plot`) and local (`shap.plots.waterfall`) attributions via `shap.TreeExplainer` inside [Credit_Risk.ipynb](Credit_Risk.ipynb) |
| **Backend API** | [main.py](main.py) powered by **FastAPI** + **Pydantic** validation, serving `POST /predict` and Swagger docs at `/docs` |
| **Web Interface** | Responsive dark navy/blue/orange **Credit Ledger** UI ([static/](static/)) with live loan-to-income ratio bar, animated SVG risk gauge, cutoff marker, and example loader |
| **Deployment** | Ready-to-deploy **Render** blueprint ([render.yaml](render.yaml)) |

---

## Architecture

<div align="center">
  <img src="./assets/architecture.svg" alt="Credit Ledger end-to-end ML and FastAPI pipeline" width="100%" />
</div>

<br />

<details>
<summary><b>📂 View Project Structure</b></summary>

```text
Credit-Risk-Assesment-using-SHAP/
├── assets/
│   ├── hero.svg              # Animated README hero banner
│   ├── architecture.svg      # Animated end-to-end pipeline diagram
│   ├── metrics.svg           # Animated CV & test performance chart
│   └── footer.svg            # Animated README footer
├── static/
│   ├── index.html            # Credit Ledger dashboard markup
│   ├── styles.css            # Dark navy / blue / orange theme
│   └── app.js                # Live ratio bar, API calls, SVG gauge logic
├── main.py                   # FastAPI server & POST /predict endpoint
├── Credit_Risk.ipynb         # EDA, modeling, calibration, SHAP & export
├── credit_risk_dataset.csv   # Source dataset (32,581 rows × 12 columns)
├── credit_risk_model.pkl     # Serialized calibrated XGBoost pipeline
├── best_threshold.pkl        # Serialized decision threshold
├── requirements.txt          # Runtime dependencies
└── render.yaml               # Render deployment blueprint
```

</details>

---

## Model Performance

Evaluated on `loan_status` (`0` = repaid, `1` = defaulted) across the cleaned credit dataset (**6,305** held-out test loans: `4,943` repaid, `1,362` defaulted).

<div align="center">
  <img src="./assets/metrics.svg" alt="Animated comparison of Logistic Regression vs XGBoost across 5-fold CV and held-out test set" width="100%" />
</div>

<br />

| Split | Model | ROC-AUC | Accuracy | Precision | Recall | F1 |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **5-Fold Stratified CV** | Logistic Regression | 0.8705 | 0.8116 | 0.5448 | 0.7781 | 0.6408 |
| **5-Fold Stratified CV** | **XGBoost** | **0.9388** | **0.9105** | **0.7978** | **0.7859** | **0.7914** |
| **Held-Out Test Set** | Baseline Logistic Regression | — | 0.82 | 0.56 | 0.79 | 0.65 |
| **Held-Out Test Set** | **Tuned XGBoost** (`RandomizedSearchCV`) | — | **0.92** | **0.84** | **0.80** | **0.82** |

> [!NOTE]
> **SHAP Explainability Scope:** Global (`shap.summary_plot`) and local (`shap.plots.waterfall`) SHAP explanations are implemented in [Credit_Risk.ipynb](Credit_Risk.ipynb) (`shap 0.49.1`, `xgboost 2.1.4`, `scikit-learn 1.7.2`, `numpy 2.2.6`). They are **not** currently returned by the `/predict` API endpoint. To re-run the notebook end to end, also install Jupyter, `shap`, `matplotlib`, `seaborn`, and `scipy`.

> [!WARNING]
> **Known Issue — Saved Threshold (`best_threshold.pkl`):** In cell 51 of [Credit_Risk.ipynb](Credit_Risk.ipynb), the F1 formula subtracts instead of multiplying:
> ```python
> f1 = 2 * (precisions - recalls) / (precisions + recalls + 1e-9)
> ```
> Because of this typo, `best_threshold.pkl` is currently saved as **`0.99965` (`99.96%`)**, causing nearly every application to return `"Low Risk"`. Replacing `-` with `*` (`precisions * recalls`), evaluating on `calibrated_model` probabilities, and re-saving `best_threshold.pkl` will fix the risk classification cutoff.

---

## Quick Start

### 1. Set up the environment (Python 3.10 recommended)

```powershell
# Windows PowerShell
py -3.10 -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### 2. Launch the server

```powershell
uvicorn main:app --reload
```

> [!TIP]
> If you moved the project folder and hit `Fatal error in launcher` when calling `uvicorn`, run `python -m uvicorn main:app --reload` instead (or recreate `venv`).

### 3. Open the app

| Interface | URL | Purpose |
| :--- | :--- | :--- |
| **Credit Ledger UI** | http://127.0.0.1:8000 | Enter borrower/loan details or click **Load example** → **Assess risk** |
| **Swagger API Docs** | http://127.0.0.1:8000/docs | Inspect schemas and test `POST /predict` interactively |

---

## API Reference

### `POST /predict`

Accepts a validated `LoanApplication` JSON payload and returns the predicted default probability, binary risk decision, cutoff threshold, and display label.

<details>
<summary><b>📋 Input Fields (11 features)</b></summary>

| Field | Type | Values / Description |
| :--- | :--- | :--- |
| `person_age` | `int` | Borrower age (years) |
| `person_income` | `float` | Annual income (USD) |
| `person_home_ownership` | `str` | `RENT`, `MORTGAGE`, `OWN`, `OTHER` |
| `person_emp_length` | `float` | Employment length (years) |
| `loan_intent` | `str` | `DEBTCONSOLIDATION`, `EDUCATION`, `HOMEIMPROVEMENT`, `MEDICAL`, `PERSONAL`, `VENTURE` |
| `loan_grade` | `str` | `A` – `G` |
| `loan_amnt` | `float` | Requested loan amount (USD) |
| `loan_int_rate` | `float` | Interest rate (%) |
| `loan_percent_income` | `float` | `loan_amnt / person_income` (auto-calculated in the UI) |
| `cb_person_default_on_file` | `str` | Prior default on file (`Y` or `N`) |
| `cb_person_cred_hist_length` | `int` | Credit history length (years) |

</details>

<details>
<summary><b>⚡ Example Request &amp; Response</b></summary>

```bash
curl -X POST http://127.0.0.1:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "person_age": 32,
    "person_income": 65000,
    "person_home_ownership": "RENT",
    "person_emp_length": 6,
    "loan_intent": "EDUCATION",
    "loan_grade": "B",
    "loan_amnt": 12000,
    "loan_int_rate": 11.5,
    "loan_percent_income": 0.1846,
    "cb_person_default_on_file": "N",
    "cb_person_cred_hist_length": 8
  }'
```

```json
{
  "default_probability": 0.025291675732078446,
  "default_prediction": 0,
  "threshold": 0.9996479749679565,
  "Result": "Low Risk"
}
```

</details>

---

## Deployment

Configured for one-click deployment on **Render** via [render.yaml](render.yaml):

| Setting | Value |
| :--- | :--- |
| **Live URL** | [https://credit-risk-assistant.onrender.com/](https://credit-risk-assistant.onrender.com/) |
| **Live API Docs** | [https://credit-risk-assistant.onrender.com/docs](https://credit-risk-assistant.onrender.com/docs) |
| **Service Name** | `credit-ledger` (`render.yaml` blueprint) |
| **Runtime / Plan** | `python` / `free` *(first request after idle may take ~30–60s to wake up)* |
| **Build Command** | `pip install -r requirements.txt` |
| **Start Command** | `uvicorn main:app --host 0.0.0.0 --port $PORT` |
| **Auto Deploy** | `true` |

---

<div align="center">
  <img src="./assets/footer.svg" alt="Credit Ledger footer" width="100%" />
</div>
