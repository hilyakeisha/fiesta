const STORAGE_KEY = "expenseVisualizerTransactions";
const CATEGORY_KEY = "expenseVisualizerCategories";
const THEME_KEY = "expenseVisualizerTheme";

const form = document.getElementById("transactionForm");
const itemNameInput = document.getElementById("itemName");
const amountInput = document.getElementById("amount");
const categorySelect = document.getElementById("category");
const transactionList = document.getElementById("transactionList");
const totalBalance = document.getElementById("totalBalance");
const monthlyTotal = document.getElementById("monthlyTotal");
const transactionCount = document.getElementById("transactionCount");
const sortBy = document.getElementById("sortBy");
const formMessage = document.getElementById("formMessage");
const emptyChart = document.getElementById("emptyChart");

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let categories = JSON.parse(localStorage.getItem(CATEGORY_KEY) || '["Food","Transport","Fun"]');
let spendingChart;

const chartColors = ["#6578df", "#f39a55", "#35bd91", "#b17cdb", "#e36f83", "#55a9c7", "#b5a24d", "#8293a8"];

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  localStorage.setItem(CATEGORY_KEY, JSON.stringify(categories));
}

function updateCategoryOptions() {
  const selected = categorySelect.value;
  categorySelect.innerHTML = "";
  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    categorySelect.appendChild(option);
  });
  if (categories.includes(selected)) categorySelect.value = selected;
}

function getSortedTransactions() {
  const sorted = [...transactions];
  switch (sortBy.value) {
    case "oldest":
      return sorted.sort((a, b) => a.createdAt - b.createdAt);
    case "amount-high":
      return sorted.sort((a, b) => b.amount - a.amount);
    case "amount-low":
      return sorted.sort((a, b) => a.amount - b.amount);
    case "category":
      return sorted.sort((a, b) => a.category.localeCompare(b.category));
    default:
      return sorted.sort((a, b) => b.createdAt - a.createdAt);
  }
}

function renderTransactions() {
  transactionList.innerHTML = "";
  const sorted = getSortedTransactions();

  if (!sorted.length) {
    transactionList.innerHTML = `
      <div class="empty-state">
        <span>＋</span>
        <p>No transactions yet</p>
        <small>Add your first expense to get started.</small>
      </div>`;
    return;
  }

  sorted.forEach(transaction => {
    const row = document.createElement("div");
    row.className = "transaction-item";

    const info = document.createElement("div");
    info.className = "item-info";

    const mark = document.createElement("div");
    mark.className = "category-mark";
    mark.textContent = transaction.category.charAt(0).toUpperCase();

    const details = document.createElement("div");
    details.style.minWidth = "0";

    const name = document.createElement("div");
    name.className = "item-name";
    name.textContent = transaction.name;

    const category = document.createElement("div");
    category.className = "item-category";
    category.textContent = `${transaction.category} · ${new Date(transaction.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}`;

    details.append(name, category);
    info.append(mark, details);

    const right = document.createElement("div");
    right.className = "item-right";

    const amount = document.createElement("span");
    amount.className = "item-amount";
    amount.textContent = formatCurrency(transaction.amount);

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${transaction.name}`);
    deleteButton.addEventListener("click", () => deleteTransaction(transaction.id));

    right.append(amount, deleteButton);
    row.append(info, right);
    transactionList.appendChild(row);
  });
}

function renderSummary() {
  const total = transactions.reduce((sum, item) => sum + item.amount, 0);
  const now = new Date();
  const thisMonth = transactions
    .filter(item => {
      const date = new Date(item.createdAt);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    })
    .reduce((sum, item) => sum + item.amount, 0);

  totalBalance.textContent = formatCurrency(total);
  monthlyTotal.textContent = formatCurrency(thisMonth);
  transactionCount.textContent = transactions.length;
}

function renderChart() {
  const totals = {};
  transactions.forEach(item => {
    totals[item.category] = (totals[item.category] || 0) + item.amount;
  });

  const labels = Object.keys(totals);
  const values = Object.values(totals);
  emptyChart.hidden = labels.length > 0;

  if (spendingChart) spendingChart.destroy();

  const legend = document.getElementById("chartLegend");
  legend.innerHTML = "";

  if (!labels.length) return;

  spendingChart = new Chart(document.getElementById("spendingChart"), {
    type: "pie",
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map((_, index) => chartColors[index % chartColors.length]),
        borderColor: getComputedStyle(document.body).getPropertyValue("--surface").trim(),
        borderWidth: 4,
        hoverOffset: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: context => ` ${context.label}: ${formatCurrency(context.raw)}`
          }
        }
      }
    }
  });

  labels.forEach((label, index) => {
    const item = document.createElement("span");
    item.className = "legend-item";
    const dot = document.createElement("i");
    dot.className = "legend-dot";
    dot.style.backgroundColor = chartColors[index % chartColors.length];
    item.append(dot, document.createTextNode(label));
    legend.appendChild(item);
  });
}

function renderApp() {
  renderTransactions();
  renderSummary();
  renderChart();
}

function deleteTransaction(id) {
  transactions = transactions.filter(item => item.id !== id);
  saveData();
  renderApp();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const name = itemNameInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categorySelect.value;

  if (!name || !Number.isFinite(amount) || amount <= 0 || !category) {
    formMessage.textContent = "Please complete all fields with a valid amount.";
    return;
  }

  transactions.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    name,
    amount,
    category,
    createdAt: Date.now()
  });

  saveData();
  form.reset();
  formMessage.textContent = "";
  renderApp();
  itemNameInput.focus();
});

document.getElementById("addCategory").addEventListener("click", () => {
  const input = document.getElementById("newCategory");
  const category = input.value.trim();

  if (!category) return;
  if (categories.some(item => item.toLowerCase() === category.toLowerCase())) {
    formMessage.textContent = "This category already exists.";
    return;
  }

  categories.push(category);
  saveData();
  updateCategoryOptions();
  categorySelect.value = category;
  input.value = "";
  formMessage.textContent = "";
});

sortBy.addEventListener("change", renderTransactions);

document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  const darkMode = document.body.classList.contains("dark");
  localStorage.setItem(THEME_KEY, darkMode ? "dark" : "light");
  document.getElementById("themeToggle").textContent = darkMode ? "☀" : "☾";
  renderChart();
});

if (localStorage.getItem(THEME_KEY) === "dark") {
  document.body.classList.add("dark");
  document.getElementById("themeToggle").textContent = "☀";
}

updateCategoryOptions();
renderApp();
