const byId = (id) => document.getElementById(id);
const form = byId("riskForm");
const submitButton = byId("submitBtn");
const submitLabel = byId("submit-label");
const errorNote = byId("errorNote");
const serviceStatus = byId("service-status");

const incomeInput = byId("person_income");
const amountInput = byId("loan_amnt");
const ratioInput = byId("loan_percent_income");

const assessment = byId("assessment");
const probabilityLabel = byId("probability");
const thresholdLabel = byId("threshold");
const riskLabel = byId("risk-label");

function updateRatio() {
  const income = parseFloat(incomeInput.value);
  const amount = parseFloat(amountInput.value);

  if (income > 0 && amount >= 0) {
    ratioInput.value = (amount / income).toFixed(2);
  }
}

incomeInput.addEventListener("input", updateRatio);
amountInput.addEventListener("input", updateRatio);
updateRatio();

async function checkService() {
  try {
    const response = await fetch("/openapi.json");
    if (!response.ok) throw new Error();
    serviceStatus.dataset.state = "ready";
    serviceStatus.textContent = "Model service online";
  } catch {
    serviceStatus.dataset.state = "unavailable";
    serviceStatus.textContent = "Model service unavailable";
  }
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitLabel.textContent = isLoading ? "Estimating risk…" : "Run assessment";
}

function renderAssessment(data) {
  const probability = data.default_probability * 100;
  const threshold = data.threshold * 100;
  const formatPercent = (number) => `${number.toFixed(1)}%`;

  assessment.dataset.risk = data.default_prediction === 1 ? "high" : "low";
  assessment.style.setProperty("--probability", `${probability}%`);
  assessment.style.setProperty("--threshold", `${threshold}%`);
  probabilityLabel.textContent = formatPercent(probability);
  thresholdLabel.textContent = formatPercent(threshold);
  riskLabel.textContent = data.Result;

  byId("assessment-placeholder").hidden = true;
  byId("verdict").hidden = false;
  byId("assessment-facts").hidden = false;
  byId("assessment-announcement").textContent =
    `${data.Result}. Estimated probability of default: ${probabilityLabel.textContent}. Decision threshold: ${thresholdLabel.textContent}.`;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  assessment.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "nearest" });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  errorNote.textContent = "";

  const fields = form.elements;
  const payload = {
    person_age: parseInt(fields.person_age.value, 10),
    person_income: parseFloat(incomeInput.value),
    person_home_ownership: fields.person_home_ownership.value,
    person_emp_length: parseFloat(fields.person_emp_length.value),
    loan_intent: fields.loan_intent.value,
    loan_grade: fields.loan_grade.value,
    loan_amnt: parseFloat(amountInput.value),
    loan_int_rate: parseFloat(fields.loan_int_rate.value),
    loan_percent_income: parseFloat(ratioInput.value),
    cb_person_default_on_file: fields.cb_person_default_on_file.value,
    cb_person_cred_hist_length: parseInt(fields.cb_person_cred_hist_length.value, 10),
  };

  setLoading(true);

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 422) {
      errorNote.textContent = "Check for missing or invalid values and try again.";
      return;
    }

    if (!response.ok) {
      errorNote.textContent = `The model service couldn’t complete the assessment (HTTP ${response.status}). Try again.`;
      return;
    }

    renderAssessment(await response.json());
  } catch {
    errorNote.textContent = "The assessment couldn’t be loaded. Check your connection and try again.";
  } finally {
    setLoading(false);
  }
});

checkService();
