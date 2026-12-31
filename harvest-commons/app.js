const crops = {
  spring: [
    { name: "Peas", type: "Nitrogen fixer", benefit: "Early protein, builds soil", desc: "One of the first gifts of the year. Peas fix nitrogen, feed the soil for later crops, and give sweet early harvests when little else is ready." },
    { name: "Kale", type: "Leafy green", benefit: "Nutrient dense, cold hardy", desc: "A resilient ally. Kale thrives in cool weather, packs minerals, and keeps giving long after other greens fade." },
    { name: "Radish", type: "Root", benefit: "Fast, breaks soil", desc: "Quick to maturity and excellent at loosening compacted ground. A patient teacher of short-cycle growing." }
  ],
  summer: [
    { name: "Tomatoes", type: "Fruit", benefit: "Abundance, versatility", desc: "The summer staple. One plant can feed many. Rich in lycopene and a reminder that heat and care produce surplus." },
    { name: "Beans", type: "Nitrogen fixer", benefit: "Protein, soil builder", desc: "Climbing or bush, beans feed people and the land. They return nitrogen and pair beautifully with corn and squash." },
    { name: "Basil", type: "Herb", benefit: "Medicine, flavor, pollinators", desc: "More than garnish. Basil supports pollinators, elevates simple food, and thrives when shared." }
  ],
  autumn: [
    { name: "Squash", type: "Storage crop", benefit: "Winter food, abundance", desc: "The great keepers. Squash stores through cold months, feeding communities when fresh greens are scarce." },
    { name: "Garlic", type: "Allium", benefit: "Medicine, long season", desc: "Planted in autumn for next year's harvest. A slow, quiet investment in future health." },
    { name: "Cover crops", type: "Soil care", benefit: "Protects and feeds soil", desc: "Not always for the plate. Rye, clover, and vetch hold the soil, add organic matter, and prepare the ground for spring." }
  ],
  winter: [
    { name: "Stored roots", type: "Staple", benefit: "Food security", desc: "Carrots, beets, and turnips kept in cool dark places become winter staples. Planning for storage is an act of care." },
    { name: "Winter greens", type: "Leafy", benefit: "Fresh nutrition in cold", desc: "Hardy varieties and protected growing keep vitamins available when the land rests." },
    { name: "Planning & rest", type: "Human practice", benefit: "Knowledge, recovery", desc: "Winter is for seed catalogs, soil tests, and rest. The commons grows in the quiet months too." }
  ]
};

let currentSeason = "spring";
let selectedCrop = null;

const canvas = document.getElementById("garden");
const ctx = canvas.getContext("2d");
let particles = [];

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  initParticles();
}
window.addEventListener("resize", resize);
resize();

function initParticles() {
  particles = [];
  const count = Math.floor((canvas.width * canvas.height) / 18000);
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.5,
      speed: Math.random() * 0.4 + 0.1,
      angle: Math.random() * Math.PI * 2
    });
  }
}

const seasonColors = {
  spring: ["#3d5a3a", "#6b8e5a", "#a8c69f"],
  summer: ["#2c1810", "#d4a373", "#e8d5c4"],
  autumn: ["#5c4033", "#c17c4a", "#e8b86d"],
  winter: ["#1a2a3a", "#8a9bb0", "#d0d8e0"]
};

function draw() {
  const colors = seasonColors[currentSeason];
  ctx.fillStyle = "rgba(26, 18, 11, 0.15)";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  particles.forEach(p => {
    p.y -= p.speed;
    p.x += Math.sin(p.angle) * 0.3;
    p.angle += 0.01;
    if (p.y < -10) p.y = canvas.height + 10;

    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.globalAlpha = 0.6;
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  requestAnimationFrame(draw);
}
draw();

function renderCrops() {
  const list = document.getElementById("cropList");
  list.innerHTML = "";
  crops[currentSeason].forEach((crop, i) => {
    const el = document.createElement("div");
    el.className = "crop-item" + (selectedCrop === i ? " active" : "");
    el.innerHTML = `<h3>${crop.name}</h3><span>${crop.type}</span>`;
    el.onclick = () => selectCrop(i);
    list.appendChild(el);
  });
  if (selectedCrop === null) selectCrop(0);
}

function selectCrop(i) {
  selectedCrop = i;
  const crop = crops[currentSeason][i];
  document.getElementById("cropName").textContent = crop.name;
  document.getElementById("cropDesc").textContent = crop.desc;
  document.getElementById("meta").innerHTML = `
    <div>${crop.type}</div>
    <div>${crop.benefit}</div>
  `;
  renderCrops();
  loadJournal();
}

document.querySelectorAll(".seasons button").forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll(".seasons button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentSeason = btn.dataset.season;
    selectedCrop = null;
    renderCrops();
  };
});

const journal = document.getElementById("journal");
function loadJournal() {
  const key = `harvest-${currentSeason}-${selectedCrop}`;
  journal.value = localStorage.getItem(key) || "";
}
journal.oninput = () => {
  if (selectedCrop === null) return;
  const key = `harvest-${currentSeason}-${selectedCrop}`;
  localStorage.setItem(key, journal.value);
};

renderCrops();
