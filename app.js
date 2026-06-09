const STORAGE_KEY = "nailSalonCatalogStyles";
const VERSION_KEY = "nailSalonCatalogVersion";
const PHONE_KEY = "nailSalonPhone";
const HERO_KEY = "nailSalonHeroImage";
const CATALOG_VERSION = "5";
const OWNER_PASSWORD = "8888";

const seedStyles = [
  {
    id: "seed-1",
    name: "ハンド/【オフ無料】人気No.1 ワンカラー",
    price: 3500,
    category: "ワンカラー",
    tags: "单色美甲",
    image: "assets/nail-hero.png",
  },
  {
    id: "seed-2",
    name: "ハンド/【オフ無料】人気No.2 カラーorラメグラデ一ンョン",
    price: 3500,
    category: "グラデーション",
    tags: "渐变美甲（颜色渐变or亮片渐变）",
    image: "assets/nail-hero.png",
  },
  {
    id: "seed-3",
    name: "ハンド/【オフ無料】人気No.3 光を纏うツヤ感O水光マグネットネイル",
    price: 3700,
    category: "マグネット",
    tags: "猫眼美甲",
    image: "assets/nail-hero.png",
  },
  {
    id: "seed-4",
    name: "ハンド/【オフ無料】迷うほど可愛い!月替わり20種から選べるトレンドネイル",
    price: 4000,
    category: "デザイン",
    tags: "可爱设计每月更新款式",
    image: "assets/nail-hero.png",
  },
  {
    id: "seed-5",
    name: "ハンド/【オフ無料】 フレンチ",
    price: 4500,
    category: "フレンチ",
    tags: "法式美甲",
    image: "assets/nail-hero.png",
  },
  {
    id: "seed-6",
    name: "ハンド/【オフ無料】 60分相談の持ち込みデザインネイル",
    price: 7000,
    category: "持ち込み",
    tags: "相谈自带款式",
    image: "assets/nail-hero.png",
  },
];

let styles = loadStyles();
let currentCategory = "全部";
let searchText = "";
let ownerMode = false;
let editingId = "";

const catalog = document.querySelector("#catalog");
const filters = document.querySelector("#filters");
const resultCount = document.querySelector("#resultCount");
const cardTemplate = document.querySelector("#cardTemplate");
const ownerToggle = document.querySelector("#ownerToggle");
const ownerPanel = document.querySelector("#ownerPanel");
const searchInput = document.querySelector("#searchInput");
const styleForm = document.querySelector("#styleForm");
const phoneForm = document.querySelector("#phoneForm");
const heroForm = document.querySelector("#heroForm");
const phoneInput = document.querySelector("#phoneInput");
const phoneDisplay = document.querySelector("#phoneDisplay");
const formTitle = document.querySelector("#formTitle");
const submitStyle = document.querySelector("#submitStyle");
const cancelEdit = document.querySelector("#cancelEdit");
const fileHint = document.querySelector("#fileHint");
const heroFileHint = document.querySelector("#heroFileHint");
const resetHero = document.querySelector("#resetHero");

renderHero();
renderPhone();
render();

ownerToggle.addEventListener("click", () => {
  if (ownerMode) {
    closeOwnerMode();
    return;
  }

  const password = window.prompt("请输入店主密码");
  if (password === null) return;

  if (password !== OWNER_PASSWORD) {
    window.alert("密码不正确");
    return;
  }

  ownerMode = true;
  phoneInput.value = localStorage.getItem(PHONE_KEY) || "";
  ownerPanel.classList.add("open");
  document.body.classList.add("owner-active");
  ownerToggle.textContent = "退出店主模式";
});

phoneForm.addEventListener("submit", (event) => {
  event.preventDefault();
  localStorage.setItem(PHONE_KEY, phoneInput.value.trim());
  renderPhone();
});

heroForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const file = new FormData(heroForm).get("heroImage");
  if (!file || !file.size) return;

  const image = await readFileAsDataUrl(file);
  localStorage.setItem(HERO_KEY, image);
  heroForm.reset();
  heroFileHint.textContent = "已保存";
  renderHero();
});

resetHero.addEventListener("click", () => {
  localStorage.removeItem(HERO_KEY);
  heroForm.reset();
  heroFileHint.textContent = "选择图片";
  renderHero();
});

searchInput.addEventListener("input", (event) => {
  searchText = event.target.value.trim().toLowerCase();
  renderCatalog();
});

styleForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(styleForm);
  const file = formData.get("image");
  const imageFromFile = file && file.size ? await readFileAsDataUrl(file) : "";

  const styleData = {
    name: formData.get("name").trim(),
    price: Number(formData.get("price")),
    category: formData.get("category"),
    tags: formData.get("tags").trim() || "新品",
  };

  if (editingId) {
    const currentStyle = styles.find((item) => item.id === editingId);
    styles = styles.map((item) =>
      item.id === editingId
        ? { ...item, ...styleData, image: imageFromFile || currentStyle.image }
        : item,
    );
    resetStyleForm();
  } else {
    styles = [
      {
        id: `style-${Date.now()}`,
        ...styleData,
        image: imageFromFile || "assets/nail-hero.png",
      },
      ...styles,
    ];
    styleForm.reset();
  }

  saveStyles();
  currentCategory = "全部";
  render();
});

cancelEdit.addEventListener("click", resetStyleForm);

catalog.addEventListener("click", (event) => {
  const editButton = event.target.closest(".edit-style");
  if (editButton) {
    startEdit(editButton.dataset.id);
    return;
  }

  const deleteButton = event.target.closest(".delete-style");
  if (!deleteButton) return;
  styles = styles.filter((item) => item.id !== deleteButton.dataset.id);
  saveStyles();
  resetStyleForm();
  render();
});

function closeOwnerMode() {
  ownerMode = false;
  ownerPanel.classList.remove("open");
  document.body.classList.remove("owner-active");
  ownerToggle.textContent = "店主模式";
  resetStyleForm();
}

function startEdit(id) {
  const item = styles.find((style) => style.id === id);
  if (!item) return;

  editingId = id;
  styleForm.elements.name.value = item.name;
  styleForm.elements.price.value = item.price;
  styleForm.elements.category.value = item.category;
  styleForm.elements.tags.value = item.tags;
  styleForm.elements.image.value = "";
  formTitle.textContent = "编辑款式";
  submitStyle.textContent = "保存";
  cancelEdit.hidden = false;
  fileHint.textContent = "不选图片则保留原图";
  ownerPanel.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetStyleForm() {
  editingId = "";
  styleForm.reset();
  formTitle.textContent = "新增款式";
  submitStyle.textContent = "添加";
  cancelEdit.hidden = true;
  fileHint.textContent = "选择图片";
}

function renderPhone() {
  const phone = localStorage.getItem(PHONE_KEY) || "";
  phoneDisplay.textContent = phone || "\u00a0";
}

function renderHero() {
  const heroImage = localStorage.getItem(HERO_KEY) || "assets/nail-hero.png";
  const hero = document.querySelector(".hero");
  hero.style.backgroundImage = `linear-gradient(180deg, rgba(45, 36, 40, 0.28), rgba(45, 36, 40, 0.08)), url("${heroImage}")`;
}

function loadStyles() {
  const storedVersion = localStorage.getItem(VERSION_KEY);
  const stored = localStorage.getItem(STORAGE_KEY);
  if (storedVersion !== CATALOG_VERSION || !stored) {
    localStorage.setItem(VERSION_KEY, CATALOG_VERSION);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedStyles));
    return seedStyles;
  }

  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) && parsed.length ? parsed : seedStyles;
  } catch {
    return seedStyles;
  }
}

function saveStyles() {
  localStorage.setItem(VERSION_KEY, CATALOG_VERSION);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(styles));
}

function render() {
  renderFilters();
  renderCatalog();
}

function renderFilters() {
  const categories = ["全部", ...new Set(styles.map((item) => item.category))];
  filters.innerHTML = "";

  categories.forEach((category) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `filter-btn${category === currentCategory ? " active" : ""}`;
    button.textContent = category;
    button.addEventListener("click", () => {
      currentCategory = category;
      render();
    });
    filters.appendChild(button);
  });
}

function renderCatalog() {
  const visibleStyles = styles.filter((item) => {
    const matchesCategory = currentCategory === "全部" || item.category === currentCategory;
    const haystack = `${item.name} ${item.category} ${item.tags}`.toLowerCase();
    return matchesCategory && haystack.includes(searchText);
  });

  catalog.innerHTML = "";
  resultCount.textContent = `${visibleStyles.length} 个款式`;

  if (!visibleStyles.length) {
    catalog.innerHTML = '<div class="empty">没有找到对应款式</div>';
    return;
  }

  visibleStyles.forEach((item) => {
    const node = cardTemplate.content.cloneNode(true);
    const image = node.querySelector("img");

    image.src = item.image;
    image.alt = item.name;
    node.querySelector(".badge").textContent = item.category;
    node.querySelector("h3").textContent = item.name;
    node.querySelector(".tags").textContent = item.tags;
    node.querySelector(".price").textContent = `${item.price}円`;
    node.querySelector(".edit-style").dataset.id = item.id;
    node.querySelector(".delete-style").dataset.id = item.id;
    catalog.appendChild(node);
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
