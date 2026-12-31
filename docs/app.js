// My Farm Helper — quiet and simple
const KEY = "flockFieldV5";

const suggestions = [
  { name: "Chickens", care: "Keep birds dry and warm with clean water and feed.", business: "Sell whole or as cuts. Both are good." },
  { name: "Eggs", care: "Collect daily. Keep cool and dry.", business: "Sell by tray or dozen." },
  { name: "Onions", care: "Water regularly. Harvest when tops fall.", business: "Store well. Sell by bunch or kg." },
  { name: "Tomatoes", care: "Stake plants. Water at the roots.", business: "Sell ripe ones quickly." },
  { name: "Potatoes", care: "Loose soil. Hill up as they grow.", business: "Store in a cool dark place." },
  { name: "Goats", care: "Space, water and shelter.", business: "Sell live or as meat." },
  { name: "Cattle", care: "Water, feed and shelter.", business: "Sell when the price is good." },
  { name: "Cabbage", care: "Keep the soil moist.", business: "Sell whole heads." },
  { name: "Maize", care: "Plant with the rains.", business: "Green mealies or dry grain." },
  { name: "Leafy greens", care: "Water often. Pick outer leaves.", business: "Sell fresh bunches." }
];

const defaultData = {
  items: ["Chickens", "Onions", "Eggs"],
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

function getTip(name) {
  return suggestions.find(s => s.name === name) || { care: "Keep them well.", business: "Sell when people need them." };
}

function renderManager() {
  const grid = document.getElementById("itemManager");
  grid.innerHTML = suggestions.map(s => {
    const active = data.items.includes(s.name);
    return `<button type="button" class="${active ? "on" : ""}" data-name="${s.name}">${s.name}</button>`;
  }).join("");

  grid.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      const name = btn.dataset.name;
      if (data.items.includes(name)) {
        data.items = data.items.filter(i => i !== name);
        delete data.stock[name];
      } else {
        data.items.push(name);
        if (data.stock[name] === undefined) data.stock[name] = 0;
      }
      save();
      renderManager();
      renderStock();
      renderSaleButtons();
    };
  });
}

document.getElementById("addCustom").onclick = () => {
  const name = prompt("What else?");
  if (!name?.trim()) return;
  const clean = name.trim();
  if (!data.items.includes(clean)) {
    data.items.push(clean);
    data.stock[clean] = 0;
    save();
    renderManager();
    renderStock();
    renderSaleButtons();
  }
};

function renderStock() {
  const board = document.getElementById("stockBoard");
  if (!data.items.length) {
    board.innerHTML = "<p class='hint'>Tap items above to start.</p>";
    return;
  }
  board.innerHTML = data.items.map(name => `
    <div class="stock-card">
      <div class="stock-info">
        <div class="num">${data.stock[name] || 0}</div>
        <div class="label tip-trigger" data-name="${name}">${name}</div>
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

  board.querySelectorAll(".tip-trigger").forEach(el => {
    el.onclick = () => {
      const tip = getTip(el.dataset.name);
      document.getElementById("tipTitle").textContent = el.dataset.name;
      document.getElementById("tipCare").textContent = tip.care;
      document.getElementById("tipBusiness").textContent = tip.business;
      document.getElementById("tipDialog").showModal();
    };
  });
}

function renderSaleButtons() {
  const container = document.getElementById("itemButtons");
  container.innerHTML = data.items.map(name => 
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
  const price = document.getElementById("price").value;
  const customer = document.getElementById("customer").value.trim();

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
  if (data.sales.length > 200) data.sales.length = 200;

  save();
  renderStock();
  renderSales();

  document.getElementById("saleMessage").textContent = "Saved";
  setTimeout(() => document.getElementById("saleMessage").textContent = "", 2000);

  selectedItem = null;
  document.querySelectorAll("#itemButtons button").forEach(b => b.classList.remove("selected"));
  document.getElementById("qtyStepper").style.display = "none";
  document.getElementById("recordSale").disabled = true;
  document.getElementById("price").value = "";
  document.getElementById("customer").value = "";
};

function todaySales() {
  const today = new Date().toDateString();
  return data.sales.filter(s => new Date(s.time).toDateString() === today);
}

function renderSales() {
  const list = document.getElementById("salesList");
  const totalEl = document.getElementById("todayTotal");
  const todays = todaySales();
  const total = todays.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  totalEl.textContent = `$ ${total.toFixed(0)}`;

  if (!todays.length) {
    list.innerHTML = "<li>Nothing sold today yet.</li>";
    return;
  }
  list.innerHTML = todays.map(s => {
    const money = s.price ? ` · $${Number(s.price).toFixed(0)}` : "";
    const who = s.customer ? ` · ${s.customer}` : "";
    return `<li>${s.qty} ${s.item}${money}${who}</li>`;
  }).join("");
}

const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save();
});

renderManager();
renderStock();
renderSaleButtons();
renderSales();
