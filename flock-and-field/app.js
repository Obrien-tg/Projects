// My Farm Helper — simple and clear for anyone
// All data stays on this device

const KEY = "flockField";

const defaultData = {
  stock: { Chickens: 0, Onions: 0, Eggs: 0 },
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

function save(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

let data = load();
let selectedItem = null;
let saleQty = 1;

// ——— Stock cards with + / – ———
function renderStock() {
  const board = document.getElementById("stockBoard");
  board.innerHTML = Object.entries(data.stock).map(([name, qty]) => `
    <div class="stock-card">
      <div class="stock-info">
        <div class="num">${qty}</div>
        <div class="label">${name}</div>
      </div>
      <div class="stepper">
        <button type="button" data-item="${name}" data-delta="-1">−</button>
        <button type="button" data-item="${name}" data-delta="1">+</button>
      </div>
    </div>
  `).join("");

  // Attach click handlers
  board.querySelectorAll(".stepper button").forEach(btn => {
    btn.onclick = () => {
      const item = btn.dataset.item;
      const delta = Number(btn.dataset.delta);
      data.stock[item] = Math.max(0, data.stock[item] + delta);
      save(data);
      renderStock();
    };
  });
}

// ——— Sale flow ———
const itemButtons = document.getElementById("itemButtons");
const qtyStepper = document.getElementById("qtyStepper");
const qtyDisplay = document.getElementById("qtyDisplay");
const recordBtn = document.getElementById("recordSale");
const message = document.getElementById("saleMessage");

itemButtons.querySelectorAll("button").forEach(btn => {
  btn.onclick = () => {
    itemButtons.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");
    selectedItem = btn.dataset.item;
    saleQty = 1;
    qtyDisplay.textContent = saleQty;
    qtyStepper.style.display = "flex";
    recordBtn.disabled = false;
    message.textContent = "";
  };
});

document.getElementById("qtyMinus").onclick = () => {
  saleQty = Math.max(1, saleQty - 1);
  qtyDisplay.textContent = saleQty;
};

document.getElementById("qtyPlus").onclick = () => {
  saleQty += 1;
  qtyDisplay.textContent = saleQty;
};

recordBtn.onclick = () => {
  if (!selectedItem) return;

  const price = document.getElementById("price").value;
  const customer = document.getElementById("customer").value.trim();

  // Reduce stock
  if (data.stock[selectedItem] !== undefined) {
    data.stock[selectedItem] = Math.max(0, data.stock[selectedItem] - saleQty);
  }

  data.sales.unshift({
    item: selectedItem,
    qty: saleQty,
    price: price || null,
    customer: customer || null,
    time: Date.now()
  });

  if (data.sales.length > 300) data.sales.length = 300;

  save(data);
  renderStock();
  renderSales();

  // Friendly confirmation
  message.textContent = `Saved! You sold ${saleQty} ${selectedItem.toLowerCase()}.`;
  setTimeout(() => message.textContent = "", 3000);

  // Reset form
  selectedItem = null;
  saleQty = 1;
  itemButtons.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
  qtyStepper.style.display = "none";
  recordBtn.disabled = true;
  document.getElementById("price").value = "";
  document.getElementById("customer").value = "";
};

// ——— Today’s money ———
function todaySales() {
  const today = new Date().toDateString();
  return data.sales.filter(s => new Date(s.time).toDateString() === today);
}

function renderSales() {
  const list = document.getElementById("salesList");
  const totalEl = document.getElementById("todayTotal");
  const todays = todaySales();

  const total = todays.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  totalEl.textContent = `R ${total.toFixed(0)}`;

  if (!todays.length) {
    list.innerHTML = "<li>No sales recorded today yet.</li>";
    return;
  }

  list.innerHTML = todays.map(s => {
    const money = s.price ? ` for R${Number(s.price).toFixed(0)}` : "";
    const who = s.customer ? ` to ${s.customer}` : "";
    return `<li>Sold ${s.qty} ${s.item.toLowerCase()}${money}${who}</li>`;
  }).join("");
}

// ——— Notes ———
const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save(data);
});

// Start
renderStock();
renderSales();
