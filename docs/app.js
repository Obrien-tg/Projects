const KEY = "flockFieldV14";

const commonItems = [
  "Chickens", "Eggs", "Onions", "Tomatoes", "Potatoes",
  "Goats", "Maize", "Cabbage", "Rape", "Beans"
];

const defaultData = {
  activeItems: ["Chickens", "Onions", "Eggs"],
  stock: { Chickens: 0, Onions: 0, Eggs: 0 },
  prices: { Chickens: 5, Onions: 1, Eggs: 0.5 },
  sales: [],
  expenses: [],
  notes: ""
};

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return saved || structuredClone(defaultData);
  } catch {
    return structuredClone(defaultData);
  }
}
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

let data = load();
let selectedItem = null;
let saleQty = 1;
let selectedExpense = null;

function getActive() {
  return data.activeItems || [];
}

function updateStockNumbers() {
  getActive().forEach(name => {
    const numEl = document.querySelector(`.num[data-item="${name}"]`);
    if (numEl) numEl.textContent = data.stock[name] || 0;
  });
}

function updatePriceDisplays() {
  getActive().forEach(name => {
    const btn = document.querySelector(`#itemButtons button[data-item="${name}"] small`);
    if (btn) btn.textContent = `$${data.prices[name] || 0}`;
  });
}

function renderChooser() {
  const chooser = document.getElementById("itemChooser");
  if (chooser.children.length) return; // only build once
  chooser.innerHTML = commonItems.map(name => {
    const on = data.activeItems.includes(name);
    return `<button type="button" class="${on ? 'on' : ''}" data-item="${name}">${name}</button>`;
  }).join("");

  chooser.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.item;
      const isOn = data.activeItems.includes(name);
      if (isOn) {
        data.activeItems = data.activeItems.filter(i => i !== name);
      } else {
        data.activeItems.push(name);
        if (data.stock[name] === undefined) data.stock[name] = 0;
        if (data.prices[name] === undefined) data.prices[name] = 0;
      }
      save();
      btn.classList.toggle('on', !isOn);
      renderStock(); // still needed when set changes
      renderSaleButtons();
    };
  });
}

function renderStock() {
  const board = document.getElementById("stockBoard");
  const items = getActive();
  if (!items.length) {
    board.innerHTML = "<p style='opacity:0.6'>Tap items above to start</p>";
    return;
  }
  // Only rebuild if the set of items changed
  const currentNames = Array.from(board.querySelectorAll('.label')).map(el => el.textContent);
  if (JSON.stringify(currentNames) === JSON.stringify(items)) {
    updateStockNumbers();
    return;
  }
  board.innerHTML = items.map(name => `
    <div class="stock-card">
      <div class="stock-info">
        <div class="num" data-item="${name}">${data.stock[name] || 0}</div>
        <div class="label">${name}</div>
        <div class="price-row">
          <span>$</span>
          <input type="number" class="price-input" data-item="${name}" value="${data.prices[name] || 0}" min="0" step="0.1" inputmode="decimal">
        </div>
      </div>
      <div class="stepper">
        <button type="button" data-item="${name}" data-delta="-1">−</button>
        <button type="button" data-item="${name}" data-delta="1">+</button>
      </div>
    </div>
  `).join("");

  board.querySelectorAll(".stepper button").forEach(btn => {
    btn.onclick = () => {
      const item = btn.dataset.item;
      const delta = Number(btn.dataset.delta);
      data.stock[item] = Math.max(0, (data.stock[item] || 0) + delta);
      save();
      updateStockNumbers();
    };
  });

  board.querySelectorAll(".price-input").forEach(input => {
    input.onchange = () => {
      const item = input.dataset.item;
      const val = parseFloat(input.value) || 0;
      data.prices[item] = Math.max(0, val);
      save();
      updatePriceDisplays();
    };
    input.onfocus = () => input.select();
  });
}

function renderSaleButtons() {
  const container = document.getElementById("itemButtons");
  const items = getActive();
  if (!items.length) {
    container.innerHTML = "<p style='opacity:0.6'>Add items first on Have</p>";
    return;
  }
  container.innerHTML = items.map(name => 
    `<button type="button" data-item="${name}">${name}<br><small>$${data.prices[name] || 0}</small></button>`
  ).join("");

  container.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedItem = btn.dataset.item;
      saleQty = 1;
      document.getElementById("qtyDisplay").textContent = "1";
      document.getElementById("qtyStepper").style.display = "flex";
      document.getElementById("recordSale").disabled = false;
    };
  });
}

document.getElementById("qtyMinus").onclick = () => {
  saleQty = Math.max(1, saleQty - 1);
  document.getElementById("qtyDisplay").textContent = saleQty;
};
document.getElementById("qtyPlus").onclick = () => {
  saleQty += 1;
  document.getElementById("qtyDisplay").textContent = saleQty;
};

document.getElementById("recordSale").onclick = () => {
  if (!selectedItem) return;
  const price = data.prices[selectedItem] || 0;
  const total = price * saleQty;
  if (data.stock[selectedItem] !== undefined) {
    data.stock[selectedItem] = Math.max(0, data.stock[selectedItem] - saleQty);
  }
  data.sales.unshift({ item: selectedItem, qty: saleQty, price, total, time: Date.now() });
  if (data.sales.length > 200) data.sales.length = 200;
  save();
  updateStockNumbers();
  renderToday();
  // lighter history update
  renderHistory();
  document.getElementById("saleMessage").textContent = "Saved";
  setTimeout(() => document.getElementById("saleMessage").textContent = "", 1500);
  selectedItem = null;
  document.querySelectorAll("#itemButtons button").forEach(b => b.classList.remove("selected"));
  document.getElementById("qtyStepper").style.display = "none";
  document.getElementById("recordSale").disabled = true;
};

// Expenses
const expButtons = document.querySelectorAll("#expenseButtons button");
expButtons.forEach(btn => {
  btn.onclick = () => {
    expButtons.forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedExpense = btn.dataset.exp;
    document.getElementById("recordExpense").disabled = false;
  };
});

document.getElementById("recordExpense").onclick = () => {
  const amount = parseFloat(document.getElementById("expenseAmount").value) || 0;
  if (!selectedExpense || amount <= 0) return;
  data.expenses.unshift({ type: selectedExpense, amount, time: Date.now() });
  if (data.expenses.length > 200) data.expenses.length = 200;
  save();
  renderToday();
  renderHistory();
  document.getElementById("expenseMessage").textContent = "Saved";
  setTimeout(() => document.getElementById("expenseMessage").textContent = "", 1500);
  document.getElementById("expenseAmount").value = "";
  expButtons.forEach(b => b.classList.remove("selected"));
  selectedExpense = null;
  document.getElementById("recordExpense").disabled = true;
};

function todaySales() {
  const today = new Date().toDateString();
  return data.sales.filter(s => new Date(s.time).toDateString() === today);
}
function todayExpenses() {
  const today = new Date().toDateString();
  return data.expenses.filter(e => new Date(e.time).toDateString() === today);
}

function renderToday() {
  const todays = todaySales();
  const todayExp = todayExpenses();
  const inMoney = todays.reduce((sum, s) => sum + (s.total || 0), 0);
  const outMoney = todayExp.reduce((sum, e) => sum + (e.amount || 0), 0);
  const left = inMoney - outMoney;

  document.getElementById("todayIn").textContent = `$ ${inMoney.toFixed(2)}`;
  document.getElementById("todayOut").textContent = `$ ${outMoney.toFixed(2)}`;
  document.getElementById("todayLeft").textContent = `$ ${left.toFixed(2)}`;

  const list = document.getElementById("salesList");
  let html = '';
  if (todays.length) {
    html += todays.map(s => `<li>Sold ${s.qty} ${s.item} — $${(s.total || 0).toFixed(2)}</li>`).join('');
  }
  if (todayExp.length) {
    html += todayExp.map(e => `<li>Spent on ${e.type} — $${(e.amount || 0).toFixed(2)}</li>`).join('');
  }
  list.innerHTML = html || "<li>Nothing yet</li>";
}

function renderHistory() {
  const container = document.getElementById("historyList");
  const all = [...data.sales.map(s => ({...s, kind:'sale'})), ...data.expenses.map(e => ({...e, kind:'exp'}))];
  if (!all.length) {
    container.innerHTML = "<p style='opacity:0.6'>No past yet</p>";
    return;
  }
  all.sort((a,b) => b.time - a.time);

  const byDay = {};
  all.forEach(entry => {
    const day = new Date(entry.time).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(entry);
  });

  let html = '';
  for (const day of Object.keys(byDay)) {
    const entries = byDay[day];
    const dayIn = entries.filter(e => e.kind==='sale').reduce((sum, e) => sum + (e.total || 0), 0);
    const dayOut = entries.filter(e => e.kind==='exp').reduce((sum, e) => sum + (e.amount || 0), 0);
    html += `<div class="history-day">
      <div class="day-header">${day} — Got $${dayIn.toFixed(2)} Spent $${dayOut.toFixed(2)}</div>
      <ul class="list">
        ${entries.map(e => e.kind==='sale' 
          ? `<li>Sold ${e.qty} ${e.item} — $${(e.total||0).toFixed(2)}</li>`
          : `<li>Spent on ${e.type} — $${(e.amount||0).toFixed(2)}</li>`
        ).join('')}
      </ul>
    </div>`;
  }
  container.innerHTML = html;
}

const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save();
});

// Tabs
const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");
tabs.forEach(tab => {
  tab.onclick = () => {
    tabs.forEach(t => t.classList.remove("active"));
    panels.forEach(p => p.classList.remove("active"));
    tab.classList.add("active");
    document.getElementById(tab.dataset.tab).classList.add("active");
  };
});

renderChooser();
renderStock();
renderSaleButtons();
renderToday();
renderHistory();
