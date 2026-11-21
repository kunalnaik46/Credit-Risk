const form = document.querySelector("#assessment");
const ratio = document.querySelector("#ratio");
const empty = document.querySelector("#empty");
const result = document.querySelector("#result");
const status = document.querySelector("#status");
const classification = document.querySelector("#classification");
const submit = document.querySelector("#submit");
const initialMessage = status.textContent;
const formatPercent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 2,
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

function loanToIncome() {
  const income = form.elements.person_income.valueAsNumber;
  const amount = form.elements.loan_amnt.valueAsNumber;
  return income > 0 && amount > 0 ? amount / income : NaN;
}

function showStatus(message, isError = false) {
  result.hidden = true;
  empty.hidden = false;
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function updateForm() {
  const fraction = loanToIncome();
  ratio.value = Number.isFinite(fraction) ? formatPercent(fraction) : "—";
  showStatus(initialMessage);
}

form.addEventListener("input", updateForm);
form.addEventListener("reset", () => {
  ratio.value = "—";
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
  submit.textContent = "Assessing…";
  showStatus("Running the credit risk model…");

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
    classification.textContent = data.Result;
    classification.classList.toggle("high", data.default_prediction === 1);
    document.querySelector("#probability").textContent = formatPercent(data.default_probability);
    document.querySelector("#threshold").textContent = formatPercent(data.threshold);
    document.querySelector("#fill").style.width = `${data.default_probability * 100}%`;
    document.querySelector("#marker").style.left = `${data.threshold * 100}%`;
    empty.hidden = true;
    result.hidden = false;
    if (window.matchMedia("(max-width: 790px)").matches) {
      document.querySelector(".results").scrollIntoView({ block: "nearest" });
    }
  } catch {
    showStatus("The assessment could not be completed. Please try again.", true);
  } finally {
    controls.forEach((control) => { control.disabled = false; });
    submit.textContent = "Assess risk";
  }
});
