const KEY = "flockFieldV6";

const items = ["Chickens", "Onions", "Eggs"];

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
function save() { localStorage.setItem(KEY, JSON.stringify(data)); }

let data = load();
let selectedItem = null;
let saleQty = 1;

function renderStock() {
  const board = document.getElementById("stockBoard");
  board.innerHTML = items.map(name => `
    <div class="stock-card">
      <div class="stock-info">
        <div class="num">${data.stock[name] || 0}</div>
        <div class="label">${name}</div>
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
      renderStock();
    };
  });
}

function renderSaleButtons() {
  const container = document.getElementById("itemButtons");
  container.innerHTML = items.map(name => 
    `<button type="button" data-item="${name}">${name}</button>`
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

  if (data.stock[selectedItem] !== undefined) {
    data.stock[selectedItem] = Math.max(0, data.stock[selectedItem] - saleQty);
  }

  data.sales.unshift({
    item: selectedItem,
    qty: saleQty,
    time: Date.now()
  });
  if (data.sales.length > 100) data.sales.length = 100;

  save();
  renderStock();
  renderSales();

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
  totalEl.textContent = `${todays.length} sales`;

  if (!todays.length) {
    list.innerHTML = "<li>Nothing yet</li>";
    return;
  }
  list.innerHTML = todays.map(s => `<li>${s.qty} ${s.item}</li>`).join("");
}

const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save();
});

renderStock();
renderSaleButtons();
renderSales();
