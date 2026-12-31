// My Farm Helper — parent items with optional parts
const KEY = "flockFieldV4";

const suggestions = [
  { name: "Chickens", canParts: true, parts: ["Whole", "Cuts"], care: "Keep birds dry, warm, with clean water and feed. Collect eggs daily if you have layers.", business: "Sell whole birds or cuts. Both bring good money. Eggs sell every day." },
  { name: "Eggs", canParts: false, care: "Collect daily. Keep cool and dry.", business: "Sell by tray or dozen. Fresh eggs are always wanted." },
  { name: "Onions", canParts: false, care: "Water regularly. Weed around them. Harvest when tops fall.", business: "Store well. Sell by bunch or kilogram." },
  { name: "Tomatoes", canParts: false, care: "Stake plants. Water at roots. Watch pests.", business: "Sell ripe ones quickly. Daily demand." },
  { name: "Potatoes", canParts: false, care: "Loose soil. Hill up as they grow.", business: "Store in cool dark place. Sell by bag or kg." },
  { name: "Goats", canParts: true, parts: ["Whole", "Meat cuts"], care: "Space to graze, water and shelter. Watch health.", business: "Sell live or as meat. Good for ceremonies and everyday." },
  { name: "Cattle", canParts: true, parts: ["Whole", "Meat cuts"], care: "Water, grazing or feed, shelter. Check regularly.", business: "Big sales when price is right. Milk can bring daily money." },
  { name: "Cabbage", canParts: false, care: "Moist soil. Protect from worms.", business: "Sell whole heads. Popular for cooking." },
  { name: "Maize", canParts: false, care: "Plant with the rains. Weed early.", business: "Green mealies or dry grain. Grain stores well." },
  { name: "Leafy greens", canParts: false, care: "Water often. Harvest outer leaves.", business: "Sell fresh bunches. Quick cash." }
];

const defaultData = {
  parents: [
    { name: "Chickens", sellParts: true, parts: ["Whole", "Cuts"] },
    { name: "Onions", sellParts: false }
  ],
  stock: { "Chickens|Whole": 0, "Chickens|Cuts": 0, Onions: 0 },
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
let selectedKey = null;
let saleQty = 1;

function stockKey(parent, part) {
  return part ? `${parent}|${part}` : parent;
}

function getParent(name) {
  return data.parents.find(p => p.name === name);
}

function getTip(name) {
  return suggestions.find(s => s.name === name) || { care: "Keep them well.", business: "Sell when people need them." };
}

// ——— Manager ———
function renderManager() {
  const grid = document.getElementById("itemManager");
  grid.innerHTML = suggestions.map(s => {
    const active = data.parents.some(p => p.name === s.name);
    return `<button type="button" class="${active ? "on" : ""}" data-name="${s.name}">${s.name}</button>`;
  }).join("");

  grid.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => toggleParent(btn.dataset.name);
  });
}

function toggleParent(name) {
  const existing = getParent(name);
  const sugg = suggestions.find(s => s.name === name);

  if (existing) {
    data.parents = data.parents.filter(p => p.name !== name);
    Object.keys(data.stock).forEach(k => {
      if (k === name || k.startsWith(name + "|")) delete data.stock[k];
    });
  } else {
    let sellParts = false;
    if (sugg?.canParts) {
      sellParts = confirm(`Do you sell ${name.toLowerCase()} in parts?\n\nOK = Yes (whole and cuts)\nCancel = Whole only`);
    }
    data.parents.push({ name, sellParts, parts: sellParts ? (sugg.parts || ["Whole", "Cuts"]) : [] });
    if (sellParts) {
      (sugg.parts || ["Whole", "Cuts"]).forEach(part => {
        data.stock[stockKey(name, part)] = 0;
      });
    } else {
      data.stock[name] = 0;
    }
  }
  save();
  renderManager();
  renderStock();
  renderSaleButtons();
}

document.getElementById("addCustom").onclick = () => {
  const name = prompt("What else do you grow or keep?");
  if (!name?.trim()) return;
  const clean = name.trim();
  if (data.parents.some(p => p.name === clean)) return;
  const sellParts = confirm(`Does ${clean} get sold in parts sometimes?\n\nOK = Yes\nCancel = No`);
  data.parents.push({ name: clean, sellParts, parts: sellParts ? ["Whole", "Cuts"] : [] });
  if (sellParts) {
    data.stock[stockKey(clean, "Whole")] = 0;
    data.stock[stockKey(clean, "Cuts")] = 0;
  } else {
    data.stock[clean] = 0;
  }
  save();
  renderManager();
  renderStock();
  renderSaleButtons();
};

// ——— Stock ———
function renderStock() {
  const board = document.getElementById("stockBoard");
  if (!data.parents.length) {
    board.innerHTML = "<p class='hint'>Add some items above first.</p>";
    return;
  }
  let html = "";
  data.parents.forEach(p => {
    if (p.sellParts) {
      html += `<div class="parent-header">${p.name}</div>`;
      p.parts.forEach(part => {
        const key = stockKey(p.name, part);
        html += stockCard(key, `${part}`, p.name);
      });
    } else {
      html += stockCard(p.name, p.name, p.name);
    }
  });
  board.innerHTML = html;

  board.querySelectorAll(".stepper button").forEach(btn => {
    btn.onclick = () => {
      const key = btn.dataset.key;
      const delta = Number(btn.dataset.delta);
      data.stock[key] = Math.max(0, (data.stock[key] || 0) + delta);
      save();
      renderStock();
    };
  });
  board.querySelectorAll(".tip-trigger").forEach(el => {
    el.onclick = () => showTip(el.dataset.parent);
  });
}

function stockCard(key, label, parent) {
  return `
    <div class="stock-card ${label !== parent ? 'part' : ''}">
      <div class="stock-info">
        <div class="num">${data.stock[key] || 0}</div>
        <div class="label tip-trigger" data-parent="${parent}">${label}</div>
      </div>
      <div class="stepper">
        <button type="button" data-key="${key}" data-delta="-1">−</button>
        <button type="button" data-key="${key}" data-delta="1">+</button>
      </div>
    </div>`;
}

function showTip(parentName) {
  const tip = getTip(parentName);
  document.getElementById("tipTitle").textContent = parentName;
  document.getElementById("tipCare").textContent = "Care: " + tip.care;
  document.getElementById("tipBusiness").textContent = "Selling: " + tip.business;
  document.getElementById("tipDialog").showModal();
}

// ——— Sale buttons ———
function renderSaleButtons() {
  const container = document.getElementById("itemButtons");
  let buttons = [];
  data.parents.forEach(p => {
    if (p.sellParts) {
      p.parts.forEach(part => {
        buttons.push({ key: stockKey(p.name, part), label: `${p.name} – ${part}`, parent: p.name });
      });
    } else {
      buttons.push({ key: p.name, label: p.name, parent: p.name });
    }
  });
  container.innerHTML = buttons.map(b => 
    `<button type="button" data-key="${b.key}" data-parent="${b.parent}">${b.label}</button>`
  ).join("");

  container.querySelectorAll("button").forEach(btn => {
    btn.onclick = () => {
      container.querySelectorAll("button").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      selectedKey = btn.dataset.key;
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
  if (!selectedKey) return;
  const price = document.getElementById("price").value;
  const customer = document.getElementById("customer").value.trim();

  if (data.stock[selectedKey] !== undefined) {
    data.stock[selectedKey] = Math.max(0, data.stock[selectedKey] - saleQty);
  }

  const parent = selectedKey.includes("|") ? selectedKey.split("|")[0] : selectedKey;
  data.sales.unshift({
    key: selectedKey,
    parent,
    qty: saleQty,
    price: price || null,
    customer: customer || null,
    time: Date.now()
  });
  if (data.sales.length > 300) data.sales.length = 300;

  save();
  renderStock();
  renderSales();

  document.getElementById("saleMessage").textContent = "Saved!";
  setTimeout(() => document.getElementById("saleMessage").textContent = "", 2500);

  selectedKey = null;
  document.querySelectorAll("#itemButtons button").forEach(b => b.classList.remove("selected"));
  document.getElementById("qtyStepper").style.display = "none";
  document.getElementById("recordSale").disabled = true;
  document.getElementById("price").value = "";
  document.getElementById("customer").value = "";
};

// ——— Today ———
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
    list.innerHTML = "<li>No sales today yet.</li>";
    return;
  }
  list.innerHTML = todays.map(s => {
    const label = s.key.includes("|") ? s.key.replace("|", " – ") : s.key;
    const money = s.price ? ` for $${Number(s.price).toFixed(0)}` : "";
    const who = s.customer ? ` to ${s.customer}` : "";
    return `<li>Sold ${s.qty} ${label}${money}${who}</li>`;
  }).join("");
}

// Notes
const notesEl = document.getElementById("orderNotes");
notesEl.value = data.notes || "";
notesEl.addEventListener("input", () => {
  data.notes = notesEl.value;
  save();
});

// Start
renderManager();
renderStock();
renderSaleButtons();
renderSales();
