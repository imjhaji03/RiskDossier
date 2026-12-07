# RiskDossier

RiskDossier is a web app that estimates the probability that a borrower will default on a consumer loan. It comes with a prefilled application so you can see how changes to income, loan terms, or credit history affect the score.

The app uses a calibrated XGBoost model served by FastAPI. It displays the estimated probability, the decision cutoff, and a **Low Risk** or **High Risk** label. It is a portfolio demo for exploring model predictions.

## How a score is calculated

1. **Enter the application.** The form collects 11 inputs covering the applicant, loan, and credit history. It fills in the loan-to-income ratio by dividing the loan amount by annual income and rounding to two decimal places. For example, a 100,000 loan on 600,000 in annual income gives a ratio of `0.17`. You can edit that value before submitting.
2. **Estimate default probability.** The browser sends the form to `POST /predict`. The saved scikit-learn pipeline fills missing numeric values with training medians and one-hot encodes categories such as loan purpose and home ownership. The calibrated XGBoost model then estimates the probability of the default class.
3. **Apply the decision cutoff.** FastAPI compares the estimated probability with the saved threshold. A probability at or above **58.87%** is labeled **High Risk**. A lower probability is labeled **Low Risk**.

| Example | Estimated default probability | Decision cutoff | Result |
| --- | ---: | ---: | --- |
| Prefilled application | 1.76% | 58.87% | Low Risk |

## Model training and evaluation

The dataset contains historical loan applications. The model was retrained on an 80/20 stratified split so the training and test sets retained a similar share of defaults. The workflow compares XGBoost with a logistic regression baseline, tunes XGBoost using five-fold cross-validation, and applies sigmoid calibration to its probability estimates.

The cutoff included with the app was selected to maximize F1 using out-of-fold predictions on the **training data**. The bundled model and cutoff were then evaluated on **6,305 test applications**.

| Test metric | Result |
| --- | ---: |
| ROC AUC | 0.954 |
| Average precision | 0.911 |
| Precision at the current cutoff | 94.0% |
| Recall at the current cutoff | 75.3% |
| F1 at the current cutoff | 0.837 |

At this cutoff, the model flagged about three quarters of the borrowers who defaulted in the test set. The training notebook also uses SHAP plots to explore feature contributions across applications and for one example. [Open the training notebook](notebooks/Credit_Risk.ipynb)

The notebook retains its original cutoff calculation. The separate out-of-fold cutoff described above is what ships in `models/best_threshold.pkl`.

## Run locally

**Windows** · With Ubuntu 24.04 installed in WSL, double-click `Run RiskDossier.bat`. It installs missing Python packages and starts the app.

**Linux** · From the project folder, run these commands with Python 3.12 available.

```sh
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app
```

Open the app and click **Run assessment** to try the sample. The server loads the saved model and threshold at startup, so you can run it with the included artifacts. [Open the local app](http://localhost:8000)

## Project layout

| Path | Purpose |
| --- | --- |
| `main.py` | FastAPI server and prediction route |
| `static/` | HTML, CSS, and JavaScript interface |
| `data/` | Credit risk dataset |
| `notebooks/` | Model training, evaluation, and SHAP analysis |
| `models/` | Saved model and decision threshold |
| `render.yaml` | Render deployment configuration |

## Deploy on Render

Create a Render Blueprint from the GitHub repository. `render.yaml` configures Python 3.12, installs the dependencies, and starts Uvicorn. Include both `.pkl` files in `models/` so the service can load them at startup.
