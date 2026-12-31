// Flock & Field — simple local farm desk
// All data lives in localStorage under the key "flockField"

const KEY = "flockField";

const defaultData = {
  stock: { Chickens: 0, Onions: 0, Eggs: 0 },
  sales: [],
  notes: ""
};

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || structuredClone(defaultData);
  } catch {
    return structuredClone(defaultData);
  }
}

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

let data = load();

// ——— Stock board ———
function renderStock() {
  const board = document.getElementById("stockBoard");
  board.innerHTML = Object.entries(data.stock)
    .map(([name, qty]) => `
      <div class="stock-card">
        <div class="num">${qty}</div>
        <div class="label">${name}</div>
      </div>
    `).join("");
}

// ——— Sales ———
function todaySales() {
  const today = new Date().toDateString();
  return data.sales.filter(s => new Date(s.time).toDateString() === today);
}

function renderSales() {
  const list = document.getElementById("salesList");
  const totalEl = document.getElementById("todayTotal");
  const todays = todaySales();

  const total = todays.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  totalEl.textContent = todays.length ? `R ${total.toFixed(2)}` : "No sales yet today";

  list.innerHTML = todays.length
    ? todays.map(s => `
        <li>${s.qty} × ${s.item} ${s.price ? `· R${Number(s.price).toFixed(2)}` : ""} ${s.customer ? `· ${s.customer}` : ""}</li>
      `).join("")
    : "<li style='opacity:0.6'>Nothing recorded yet</li>";
}

// ——— Notes ———
const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save(data);
});

// ——— Sale form ———
document.getElementById("saleForm").addEventListener("submit", e => {
  e.preventDefault();
  const item = document.getElementById("item").value;
  const qty = Number(document.getElementById("qty").value);
  const price = document.getElementById("price").value;
  const customer = document.getElementById("customer").value.trim();

  if (!item || qty < 1) return;

  // Reduce stock if we track it
  if (data.stock[item] !== undefined) {
    data.stock[item] = Math.max(0, data.stock[item] - qty);
  }

  data.sales.unshift({
    item,
    qty,
    price: price || null,
    customer: customer || null,
    time: Date.now()
  });

  // Keep only last 200 sales
  if (data.sales.length > 200) data.sales.length = 200;

  save(data);
  renderStock();
  renderSales();
  e.target.reset();
});

// ——— Stock adjust dialog ———
const dialog = document.getElementById("stockDialog");
document.getElementById("adjustStock").onclick = () => {
  document.getElementById("stockChickens").value = data.stock.Chickens;
  document.getElementById("stockOnions").value = data.stock.Onions;
  document.getElementById("stockEggs").value = data.stock.Eggs;
  dialog.showModal();
};

document.getElementById("cancelStock").onclick = () => dialog.close();

document.getElementById("stockForm").onsubmit = e => {
  e.preventDefault();
  data.stock.Chickens = Number(document.getElementById("stockChickens").value) || 0;
  data.stock.Onions = Number(document.getElementById("stockOnions").value) || 0;
  data.stock.Eggs = Number(document.getElementById("stockEggs").value) || 0;
  save(data);
  renderStock();
  dialog.close();
};

// Initial render
renderStock();
renderSales();
