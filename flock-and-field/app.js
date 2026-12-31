// My Farm Helper — choose your own items
// Common Zimbabwean mini-farm produce with simple care & business tips

const KEY = "flockFieldV3";

const suggestions = [
  { name: "Whole chickens", care: "Keep live birds dry, warm and with clean water and feed. Process them cleanly when selling.", business: "Sell whole birds dressed or live. Popular for weekends, holidays and family meals." },
  { name: "Chicken cuts", care: "Keep cut pieces cold and clean. Sell them the same day if you can.", business: "Cuts (legs, wings, pieces) sell well by weight. Many people buy smaller amounts this way." },
  { name: "Eggs", care: "Collect eggs daily. Keep them in a cool, dry place away from sun.", business: "Eggs sell well every day. Sell by tray or dozen. Fresh eggs fetch a better price." },
  { name: "Onions", care: "Water regularly but do not flood. Weed around them. Harvest when the tops fall over.", business: "Onions store well. Sell in small bunches or by the kilogram. Good for markets and neighbours." },
  { name: "Tomatoes", care: "Stake the plants so they do not touch the ground. Water at the roots. Watch for pests.", business: "Sell ripe ones quickly. People buy them daily. Surplus can be sold to shops or dried." },
  { name: "Potatoes", care: "Plant in loose soil. Hill up the soil around the plants as they grow. Water evenly.", business: "Potatoes store for weeks in a cool dark place. Sell by the bag or kilogram." },
  { name: "Cabbage", care: "Keep the soil moist. Protect from cabbage worms. Harvest when heads are firm.", business: "Sell whole heads. Popular for relish and cooking. Good at markets." },
  { name: "Maize", care: "Plant at the right time for rain. Weed early. Watch for armyworm.", business: "Sell green mealies or dry grain. Dry grain stores well for the year." },
  { name: "Beans", care: "Support climbing types. Water when flowering. Harvest when pods are dry.", business: "Dry beans keep for months. Sell by the cup or kilogram. Good protein for families." },
  { name: "Goats", care: "Give them space to graze. Provide water and shelter. Watch for sickness.", business: "Goats sell well for ceremonies and meat. Keep good records of which ones you sell." },
  { name: "Cattle", care: "Provide water, grazing or feed, and shelter. Check them regularly.", business: "Cattle are a big asset. Sell when the price is good. Milk can also bring daily money." },
  { name: "Leafy greens", care: "Water often. Harvest outer leaves so the plant keeps growing. Protect from pests.", business: "Sell in small bunches. People buy them fresh every few days. Good quick cash." },
  { name: "Sweet potatoes", care: "Plant slips in ridges. They need less water than many crops. Harvest when leaves yellow.", business: "They store well. Sell by the bag or piece. Popular and filling." },
  { name: "Pumpkins", care: "Give them space to run. Water at the base. Harvest when the stem is hard.", business: "Pumpkins keep for months. Sell whole. Good for cooking and storage." }
];

const defaultData = {
  items: ["Whole chickens", "Chicken cuts", "Eggs", "Onions"],
  stock: { "Whole chickens": 0, "Chicken cuts": 0, Eggs: 0, Onions: 0 },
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

function getTip(name) {
  return suggestions.find(s => s.name === name) || {
    care: "Keep them healthy and clean. Watch them every day.",
    business: "Sell when people need them. Fresh and well-kept things sell better."
  };
}

// ——— Item manager ———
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
      save(data);
      renderManager();
      renderStock();
      renderSaleButtons();
    };
  });
}

document.getElementById("addCustom").onclick = () => {
  const name = prompt("What else do you grow or keep? (e.g. Carrots, Ducks)");
  if (!name || !name.trim()) return;
  const clean = name.trim();
  if (!data.items.includes(clean)) {
    data.items.push(clean);
    data.stock[clean] = 0;
    save(data);
    renderManager();
    renderStock();
    renderSaleButtons();
  }
};

// ——— Stock ———
function renderStock() {
  const board = document.getElementById("stockBoard");
  if (!data.items.length) {
    board.innerHTML = "<p class='hint'>Add some items above first.</p>";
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
      save(data);
      renderStock();
    };
  });

  board.querySelectorAll(".tip-trigger").forEach(el => {
    el.onclick = () => showTip(el.dataset.name);
  });
}

function showTip(name) {
  const tip = getTip(name);
  document.getElementById("tipTitle").textContent = name;
  document.getElementById("tipCare").textContent = "Care: " + tip.care;
  document.getElementById("tipBusiness").textContent = "Selling: " + tip.business;
  document.getElementById("tipDialog").showModal();
}

// ——— Sales buttons ———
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
      document.getElementById("qtyDisplay").textContent = saleQty;
      document.getElementById("qtyStepper").style.display = "flex";
      document.getElementById("recordSale").disabled = false;
      document.getElementById("saleMessage").textContent = "";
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
  if (data.sales.length > 300) data.sales.length = 300;

  save(data);
  renderStock();
  renderSales();

  document.getElementById("saleMessage").textContent = `Saved! You sold ${saleQty} ${selectedItem.toLowerCase()}.`;
  setTimeout(() => document.getElementById("saleMessage").textContent = "", 3000);

  selectedItem = null;
  saleQty = 1;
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
    list.innerHTML = "<li>No sales recorded today yet.</li>";
    return;
  }
  list.innerHTML = todays.map(s => {
    const money = s.price ? ` for $${Number(s.price).toFixed(0)}` : "";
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
renderManager();
renderStock();
renderSaleButtons();
renderSales();
