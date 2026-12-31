const KEY = "flockFieldV11";

const defaultItems = ["Chickens", "Onions", "Eggs"];

const defaultData = {
  items: defaultItems,
  stock: { Chickens: 0, Onions: 0, Eggs: 0 },
  prices: { Chickens: 5, Onions: 1, Eggs: 0.5 },
  sales: [],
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

function getItems() {
  return data.items || defaultItems;
}

function updateStockNumbers() {
  getItems().forEach(name => {
    const numEl = document.querySelector(`.num[data-item="${name}"]`);
    if (numEl) numEl.textContent = data.stock[name] || 0;
  });
}

function updatePriceDisplays() {
  getItems().forEach(name => {
    const btn = document.querySelector(`#itemButtons button[data-item="${name}"] small`);
    if (btn) btn.textContent = `$${data.prices[name] || 0}`;
  });
}

function renderStock() {
  const board = document.getElementById("stockBoard");
  const items = getItems();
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
  const items = getItems();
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

  data.sales.unshift({
    item: selectedItem,
    qty: saleQty,
    price: price,
    total: total,
    time: Date.now()
  });
  if (data.sales.length > 300) data.sales.length = 300;

  save();
  updateStockNumbers();
  renderSales();
  renderHistory();

  document.getElementById("saleMessage").textContent = "Saved";
  setTimeout(() => document.getElementById("saleMessage").textContent = "", 1500);

  selectedItem = null;
  document.querySelectorAll("#itemButtons button").forEach(b => b.classList.remove("selected"));
  document.getElementById("qtyStepper").style.display = "none";
  document.getElementById("recordSale").disabled = true;
};

function todaySales() {
  const today = new Date().toDateString();
  return data.sales.filter(s => new Date(s.time).toDateString() === today);
}

function renderSales() {
  const list = document.getElementById("salesList");
  const totalEl = document.getElementById("todayTotal");
  const todays = todaySales();
  const money = todays.reduce((sum, s) => sum + (s.total || 0), 0);
  totalEl.textContent = `$ ${money.toFixed(2)}`;

  if (!todays.length) {
    list.innerHTML = "<li>Nothing yet</li>";
    return;
  }
  list.innerHTML = todays.map(s => `<li>${s.qty} ${s.item} — $${(s.total || 0).toFixed(2)}</li>`).join("");
}

function renderHistory() {
  const container = document.getElementById("historyList");
  if (!data.sales.length) {
    container.innerHTML = "<p style='opacity:0.6'>No past sales yet</p>";
    return;
  }

  const byDay = {};
  data.sales.forEach(s => {
    const day = new Date(s.time).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    if (!byDay[day]) byDay[day] = [];
    byDay[day].push(s);
  });

  let html = '';
  for (const day of Object.keys(byDay)) {
    const daySales = byDay[day];
    const dayTotal = daySales.reduce((sum, s) => sum + (s.total || 0), 0);
    html += `<div class="history-day">
      <div class="day-header">${day} — $${dayTotal.toFixed(2)}</div>
      <ul class="list">
        ${daySales.map(s => `<li>${s.qty} ${s.item} — $${(s.total || 0).toFixed(2)}</li>`).join('')}
      </ul>
    </div>`;
  }
  container.innerHTML = html;
}

document.getElementById("addItemBtn").onclick = () => {
  const name = prompt("What do you sell?");
  if (!name || !name.trim()) return;
  const clean = name.trim();
  if (data.items.includes(clean)) return;
  data.items.push(clean);
  if (!data.stock[clean]) data.stock[clean] = 0;
  if (!data.prices[clean]) data.prices[clean] = 0;
  save();
  renderStock();
  renderSaleButtons();
};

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

renderStock();
renderSaleButtons();
renderSales();
renderHistory();
