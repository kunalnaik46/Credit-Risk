# Credit Ledger — Credit Risk Assessment using SHAP

An end-to-end machine learning project and web application for estimating loan default risk using **XGBoost**, **scikit-learn** probability calibration, **SHAP** explainability, and a **FastAPI** web interface (**Credit Ledger**).

---

## Features

- **Model Training & Explainability ([Credit_Risk.ipynb](Credit_Risk.ipynb))**
  - Exploratory data analysis, deduplication, and outlier filtering on `credit_risk_dataset.csv` (32,581 rows, 12 columns).
  - Class imbalance handling and preprocessing pipelines (`ColumnTransformer` with median imputation, one-hot encoding, and scaling for Logistic Regression).
  - 5-fold stratified cross-validation comparing **Logistic Regression** vs. **XGBoost**.
  - Hyperparameter tuning with `RandomizedSearchCV` (150 candidates × 5 folds optimizing `average_precision`).
  - Sigmoid probability calibration via `CalibratedClassifierCV(method="sigmoid", cv=5)`.
  - Global (`summary_plot`) and local (`waterfall`) feature attribution with **SHAP** (`TreeExplainer`).
  - False positive / false negative error analysis and model export via `joblib`.
- **FastAPI Backend ([main.py](main.py))**
  - Loads `credit_risk_model.pkl` and `best_threshold.pkl` on startup via FastAPI lifespan hooks.
  - Exposes `POST /predict` with Pydantic request validation and interactive Swagger docs at `/docs`.
  - Serves the frontend directly from `static/` at `/`.
- **Credit Ledger Web UI ([static/](static/))**
  - Dark navy, blue, and orange responsive interface with automatic **loan-to-income ratio** calculation and progress indicator (highlights in orange at `>= 35%`).
  - Built-in **Load example** button for quick testing.
  - Animated SVG semicircular probability gauge with decision-threshold marker, linear probability-vs-threshold bar, cutoff delta badge, and loan summary cards.
- **Deployment Ready ([render.yaml](render.yaml))**
  - Preconfigured Render web service blueprint (`credit-ledger`).

---

## Project Structure

```text
Credit-Risk-Assesment-using-SHAP/
├── main.py                   # FastAPI server and /predict endpoint
├── static/
│   ├── index.html            # Credit Ledger UI markup
│   ├── styles.css            # Dark navy/blue/orange stylesheet
│   └── app.js                # Form logic, live ratio, and gauge updates
├── Credit_Risk.ipynb         # EDA, training, tuning, calibration, and SHAP analysis
├── credit_risk_dataset.csv   # Source dataset (32,581 rows × 12 columns)
├── credit_risk_model.pkl     # Saved calibrated XGBoost pipeline
├── best_threshold.pkl        # Saved classification threshold
├── requirements.txt          # Runtime dependencies
└── render.yaml               # Render deployment configuration
```

---

## Getting Started

### Prerequisites
- Python **3.10** (matches the serialized model environment; key versions used during training: `xgboost 2.1.4`, `scikit-learn 1.7.2`, `numpy 2.2.6`, `shap 0.49.1`).

### Installation

```powershell
# Create and activate a virtual environment (Windows PowerShell)
py -3.10 -m venv venv
.\venv\Scripts\Activate.ps1

# Install runtime dependencies
pip install -r requirements.txt
```

On macOS/Linux:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Run the Web App Locally

```powershell
uvicorn main:app --reload
```

> **Tip:** If you moved the project folder and see a `Fatal error in launcher` error for `uvicorn.exe`, run `python -m uvicorn main:app --reload` instead (or recreate `venv`).

Once running, open:
- **Web UI:** http://127.0.0.1:8000  
  Click **Load example** → **Assess risk** to test a prediction immediately.
- **Interactive API Docs (Swagger):** http://127.0.0.1:8000/docs

---

## API Reference

### `POST /predict`

Evaluates a single loan application and returns the predicted default probability and risk label.

**Request body (JSON)**

| Field | Type | Description |
| :--- | :--- | :--- |
| `person_age` | `int` | Borrower age in years |
| `person_income` | `float` | Annual income (USD) |
| `person_home_ownership` | `str` | `RENT`, `MORTGAGE`, `OWN`, or `OTHER` |
| `person_emp_length` | `float` | Employment length in years |
| `loan_intent` | `str` | `DEBTCONSOLIDATION`, `EDUCATION`, `HOMEIMPROVEMENT`, `MEDICAL`, `PERSONAL`, or `VENTURE` |
| `loan_grade` | `str` | Loan grade (`A`–`G`) |
| `loan_amnt` | `float` | Requested loan amount (USD) |
| `loan_int_rate` | `float` | Interest rate (%) |
| `loan_percent_income` | `float` | Loan amount divided by annual income (auto-computed in the UI) |
| `cb_person_default_on_file` | `str` | Prior default on file (`Y` or `N`) |
| `cb_person_cred_hist_length` | `int` | Credit history length in years |

**Example request**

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

**Example response**

```json
{
  "default_probability": 0.025291675732078446,
  "default_prediction": 0,
  "threshold": 0.9996479749679565,
  "Result": "Low Risk"
}
```

---

## Model Performance

Metrics recorded in [Credit_Risk.ipynb](Credit_Risk.ipynb) predicting `loan_status` (`0` = repaid, `1` = defaulted) across the cleaned dataset (test split: `6,305` rows — `4,943` repaid, `1,362` defaulted).

### 5-Fold Stratified Cross-Validation

| Model | ROC-AUC | Accuracy | Precision | Recall | F1 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Logistic Regression | 0.8705 | 0.8116 | 0.5448 | 0.7781 | 0.6408 |
| XGBoost | 0.9388 | 0.9105 | 0.7978 | 0.7859 | 0.7914 |

### Test Set Comparison

| Model | Accuracy | Precision | Recall | F1 |
| :--- | :---: | :---: | :---: | :---: |
| Baseline Logistic Regression | 0.82 | 0.56 | 0.79 | 0.65 |
| Tuned XGBoost (`RandomizedSearchCV`) | 0.92 | 0.84 | 0.80 | 0.82 |

> **SHAP Explainability:** Global (`shap.summary_plot`) and individual (`shap.plots.waterfall`) SHAP explanations are generated inside [Credit_Risk.ipynb](Credit_Risk.ipynb) and are not currently returned by the `/predict` API endpoint. To run the notebook from scratch, install Jupyter and `shap`, `matplotlib`, `seaborn`, and `scipy` in addition to `requirements.txt`.

---

## Known Issue

- **Saved classification threshold (`best_threshold.pkl`):** In the threshold-optimization cell of [Credit_Risk.ipynb](Credit_Risk.ipynb) (cell 51), the F1 formula currently subtracts instead of multiplying (`2 * (precisions - recalls) / (precisions + recalls + 1e-9)`). This caused `best_threshold.pkl` to be saved as **`0.99965` (`99.96%`)**, so almost all predictions classify as `"Low Risk"` regardless of default probability. Fix the operator to `*` (`precisions * recalls`), compute probabilities from the final model (`calibrated_model`), and re-save `best_threshold.pkl` to restore accurate risk labels.

---

## Deployment

This repository includes [render.yaml](render.yaml) for deployment on [Render](https://render.com):

- **Build command:** `pip install -r requirements.txt`
- **Start command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Auto-deploy:** enabled
