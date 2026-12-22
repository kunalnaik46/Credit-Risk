const form = document.querySelector("#assessment");
const ratio = document.querySelector("#ratio");
const ratioBar = document.querySelector("#ratio-bar");
const derivedBox = document.querySelector("#derived-box");
const empty = document.querySelector("#empty");
const emptyTitle = document.querySelector(".empty-title");
const result = document.querySelector("#result");
const status = document.querySelector("#status");
const classification = document.querySelector("#classification");
const classificationText = document.querySelector("#classification-text");
const deltaChip = document.querySelector("#delta-chip");
const gaugeFill = document.querySelector("#gauge-fill");
const gaugeThreshold = document.querySelector("#gauge-threshold");
const fillBar = document.querySelector("#fill");
const marker = document.querySelector("#marker");
const submit = document.querySelector("#submit");
const submitLabel = submit.querySelector("span");

const initialTitle = emptyTitle.textContent;
const initialMessage = status.textContent;
const ARC_LENGTH = Math.PI * 88; // Matches r=88 semicircle path in index.html

const formatPercent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
}).format;

const formatCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}).format;

const example = {
  person_age: 32,
  person_income: 65000,
  person_home_ownership: "RENT",
  person_emp_length: 6,
  loan_intent: "EDUCATION",
  loan_grade: "B",
  loan_amnt: 12000,
  loan_int_rate: 11.5,
  cb_person_default_on_file: "N",
  cb_person_cred_hist_length: 8,
};

function clamp01(value) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function loanToIncome() {
  const income = form.elements.person_income.valueAsNumber;
  const amount = form.elements.loan_amnt.valueAsNumber;
  return income > 0 && amount > 0 ? amount / income : NaN;
}

function updateDerivedBar(fraction) {
  if (!Number.isFinite(fraction)) {
    ratio.value = "—";
    ratioBar.style.width = "0%";
    derivedBox.classList.remove("elevated");
    return;
  }
  ratio.value = formatPercent(fraction);
  ratioBar.style.width = `${Math.min(100, fraction * 100)}%`;
  derivedBox.classList.toggle("elevated", fraction >= 0.35);
}

function showStatus(message, isError = false, title = initialTitle) {
  result.hidden = true;
  empty.hidden = false;
  empty.classList.toggle("has-error", isError);
  emptyTitle.textContent = isError ? "Could not assess" : title;
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function updateGauge(probability, threshold, isHigh) {
  const p = clamp01(probability);
  const t = clamp01(threshold);

  gaugeFill.style.strokeDasharray = String(ARC_LENGTH);
  gaugeFill.style.strokeDashoffset = String(ARC_LENGTH * (1 - p));
  gaugeFill.classList.toggle("high", isHigh);

  const angle = Math.PI * (1 - t);
  const cx = 120;
  const cy = 114;
  const innerR = 77;
  const outerR = 99;
  gaugeThreshold.setAttribute("x1", (cx + innerR * Math.cos(angle)).toFixed(2));
  gaugeThreshold.setAttribute("y1", (cy - innerR * Math.sin(angle)).toFixed(2));
  gaugeThreshold.setAttribute("x2", (cx + outerR * Math.cos(angle)).toFixed(2));
  gaugeThreshold.setAttribute("y2", (cy - outerR * Math.sin(angle)).toFixed(2));
}

function updateForm() {
  updateDerivedBar(loanToIncome());
  showStatus(initialMessage);
}

form.addEventListener("input", updateForm);
form.addEventListener("reset", () => {
  updateDerivedBar(NaN);
  showStatus(initialMessage);
});

document.querySelector("#example").addEventListener("click", () => {
  for (const [name, value] of Object.entries(example)) {
    form.elements[name].value = value;
  }
  updateForm();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) {
    return;
  }

  const fraction = loanToIncome();
  if (!Number.isFinite(fraction)) {
    showStatus("Enter a valid loan amount and annual income.", true);
    return;
  }

  const payload = Object.fromEntries(new FormData(form));
  for (const input of form.querySelectorAll('input[type="number"]')) {
    payload[input.name] = input.valueAsNumber;
  }
  payload.loan_percent_income = fraction;

  const controls = form.querySelectorAll("fieldset, button");
  controls.forEach((control) => { control.disabled = true; });
  submitLabel.textContent = "Assessing…";
  showStatus("Running the credit risk model…", false, "Scoring application");

  try {
    const response = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.status === 422) {
      showStatus("Check the application fields and submit again.", true);
      return;
    }
    if (!response.ok) throw new Error("Prediction request failed");

    const data = await response.json();
    const isHigh = data.default_prediction === 1;
    const prob = clamp01(data.default_probability);
    const thresh = clamp01(data.threshold);
    const diffPts = (prob - thresh) * 100;
    const absPts = Math.abs(diffPts).toFixed(1);

    classificationText.textContent = data.Result;
    classification.classList.toggle("high", isHigh);

    if (Math.abs(diffPts) < 0.05) {
      deltaChip.textContent = "At threshold";
      document.querySelector("#summary-delta").textContent = "0.0 pts";
    } else if (diffPts > 0) {
      deltaChip.textContent = `+${absPts} pts above cutoff`;
      document.querySelector("#summary-delta").textContent = `+${absPts} pts`;
    } else {
      deltaChip.textContent = `${absPts} pts below cutoff`;
      document.querySelector("#summary-delta").textContent = `-${absPts} pts`;
    }

    document.querySelector("#probability").textContent = formatPercent(prob);
    document.querySelector("#threshold").textContent = formatPercent(thresh);
    document.querySelector("#summary-amount").textContent = formatCurrency(payload.loan_amnt);
    document.querySelector("#summary-ratio").textContent = formatPercent(fraction);

    fillBar.style.width = `${prob * 100}%`;
    fillBar.classList.toggle("high", isHigh);
    marker.style.left = `${thresh * 100}%`;
    updateGauge(prob, thresh, isHigh);

    empty.hidden = true;
    result.hidden = false;
    if (window.matchMedia("(max-width: 920px)").matches) {
      document.querySelector(".results").scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  } catch {
    showStatus("The assessment could not be completed. Confirm the server is running and try again.", true);
  } finally {
    controls.forEach((control) => { control.disabled = false; });
    submitLabel.textContent = "Assess risk";
  }
});
