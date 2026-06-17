const SUPABASE_URL = "https://injvadszkjofbkrwfzip.supabase.co";
const SUPABASE_KEY = "sb_publishable_BvFmS9fkRp67n9oZUZLPrQ_04QPIydj";
const OWNER_PASSWORD = "8888";
const DEFAULT_IMAGE = "assets/nail-hero.png";
const BUCKET = "nail-images";

const seedStyles = [
  {
    id: "seed-1",
    name: "ハンド/【オフ無料】人気No.1 ワンカラー",
    price: 3500,
    category: "ワンカラー",
    tags: "单色美甲",
    image: DEFAULT_IMAGE,
  },
  {
    id: "seed-2",
    name: "ハンド/【オフ無料】人気No.2 カラーorラメグラデ一ンョン",
    price: 3500,
    category: "グラデーション",
    tags: "渐变美甲（颜色渐变or亮片渐变）",
    image: DEFAULT_IMAGE,
  },
  {
    id: "seed-3",
    name: "ハンド/【オフ無料】人気No.3 光を纏うツヤ感O水光マグネットネイル",
    price: 3700,
    category: "マグネット",
    tags: "猫眼美甲",
    image: DEFAULT_IMAGE,
  },
  {
    id: "seed-4",
    name: "ハンド/【オフ無料】迷うほど可愛い!月替わり20種から選べるトレンドネイル",
    price: 4000,
    category: "デザイン",
    tags: "可爱设计每月更新款式",
    image: DEFAULT_IMAGE,
  },
  {
    id: "seed-5",
    name: "ハンド/【オフ無料】 フレンチ",
    price: 4500,
    category: "フレンチ",
    tags: "法式美甲",
    image: DEFAULT_IMAGE,
  },
  {
    id: "seed-6",
    name: "ハンド/【オフ無料】 60分相談の持ち込みデザインネイル",
    price: 7000,
    category: "持ち込み",
    tags: "相谈自带款式",
    image: DEFAULT_IMAGE,
  },
];

const supabaseClient = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);

let styles = [...seedStyles];
let phoneValue = "";
let heroImage = DEFAULT_IMAGE;
let currentCategory = "全部";
let searchText = "";
let ownerMode = false;
let editingId = "";
let cloudReady = false;

const catalog = document.querySelector("#catalog");
const filters = document.querySelector("#filters");
const resultCount = document.querySelector("#resultCount");
const syncStatus = document.querySelector("#syncStatus");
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

init();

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
  phoneInput.value = phoneValue;
  ownerPanel.classList.add("open");
  document.body.classList.add("owner-active");
  ownerToggle.textContent = "退出店主模式";
});

phoneForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const nextPhone = phoneInput.value.trim();
    await saveSetting("phone", nextPhone);
    phoneValue = nextPhone;
    renderPhone();
    setStatus("电话已保存");
  } catch (error) {
    handleError(error);
  }
});

heroForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const file = new FormData(heroForm).get("heroImage");
    if (!file || !file.size) return;

    setStatus("正在上传封面...");
    const imageUrl = await uploadImage(file, "hero");
    await saveSetting("hero_image_url", imageUrl);
    heroImage = imageUrl;
    heroForm.reset();
    heroFileHint.textContent = "已保存";
    renderHero();
    setStatus("封面已同步");
  } catch (error) {
    handleError(error);
  }
});

resetHero.addEventListener("click", async () => {
  try {
    await saveSetting("hero_image_url", DEFAULT_IMAGE);
    heroImage = DEFAULT_IMAGE;
    heroForm.reset();
    heroFileHint.textContent = "选择图片";
    renderHero();
    setStatus("封面已恢复默认");
  } catch (error) {
    handleError(error);
  }
});

searchInput.addEventListener("input", (event) => {
  searchText = event.target.value.trim().toLowerCase();
  renderCatalog();
});

styleForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const formData = new FormData(styleForm);
    const file = formData.get("image");
    const imageFromFile = file && file.size ? await uploadImage(file, "styles") : "";

    const styleData = {
      name: formData.get("name").trim(),
      price: Number(formData.get("price")),
      category: formData.get("category"),
      tags: formData.get("tags").trim() || "新品",
    };

    setStatus(editingId ? "正在保存款式..." : "正在添加款式...");

    if (editingId) {
      const currentStyle = styles.find((item) => item.id === editingId);
      const nextStyle = {
        ...styleData,
        image_url: imageFromFile || currentStyle.image,
      };

      await updateStyle(editingId, nextStyle);
      resetStyleForm();
    } else {
      await addStyle({
        ...styleData,
        image_url: imageFromFile || DEFAULT_IMAGE,
        sort_order: styles.length + 1,
      });
      styleForm.reset();
    }

    currentCategory = "全部";
    await loadCloudData();
    render();
    setStatus("款式已同步");
  } catch (error) {
    handleError(error);
  }
});

cancelEdit.addEventListener("click", resetStyleForm);

catalog.addEventListener("click", async (event) => {
  const editButton = event.target.closest(".edit-style");
  if (editButton) {
    startEdit(editButton.dataset.id);
    return;
  }

  const deleteButton = event.target.closest(".delete-style");
  if (!deleteButton) return;

  if (!window.confirm("确定移除这个款式吗？")) return;

  try {
    await deleteStyle(deleteButton.dataset.id);
    resetStyleForm();
    await loadCloudData();
    render();
    setStatus("款式已移除");
  } catch (error) {
    handleError(error);
  }
});

async function init() {
  renderHero();
  renderPhone();
  render();
  await loadCloudData();
  renderHero();
  renderPhone();
  render();
}

async function loadCloudData() {
  if (!supabaseClient) {
    setStatus("未连接云端，正在使用本地默认数据");
    return;
  }

  try {
    const [{ data: styleRows, error: styleError }, { data: settingRows, error: settingError }] =
      await Promise.all([
        supabaseClient
          .from("nail_styles")
          .select("id,name,price,category,tags,image_url,sort_order,created_at")
          .order("sort_order", { ascending: true })
          .order("created_at", { ascending: true }),
        supabaseClient.from("nail_settings").select("key,value"),
      ]);

    if (styleError) throw styleError;
    if (settingError) throw settingError;

    if (Array.isArray(styleRows) && styleRows.length) {
      styles = styleRows.map((row) => ({
        id: row.id,
        name: row.name,
        price: row.price,
        category: row.category,
        tags: row.tags || "",
        image: row.image_url || DEFAULT_IMAGE,
      }));
    }

    const settings = Object.fromEntries((settingRows || []).map((row) => [row.key, row.value || ""]));
    phoneValue = settings.phone || "";
    heroImage = settings.hero_image_url || DEFAULT_IMAGE;
    cloudReady = true;
    setStatus("云端数据已同步");
  } catch (error) {
    cloudReady = false;
    console.error(error);
    setStatus(`云端读取失败：${error.message}`);
  }
}

async function saveSetting(key, value) {
  requireCloud();
  const { error } = await supabaseClient.from("nail_settings").upsert({ key, value });
  if (error) throw error;
}

async function addStyle(styleData) {
  requireCloud();
  const { error } = await supabaseClient.from("nail_styles").insert(styleData);
  if (error) throw error;
}

async function updateStyle(id, styleData) {
  requireCloud();
  const { error } = await supabaseClient.from("nail_styles").update(styleData).eq("id", id);
  if (error) throw error;
}

async function deleteStyle(id) {
  requireCloud();
  const { error } = await supabaseClient.from("nail_styles").delete().eq("id", id);
  if (error) throw error;
}

async function uploadImage(file, folder) {
  requireCloud();
  const extension = file.name.split(".").pop() || "png";
  const cleanExtension = extension.replace(/[^a-z0-9]/gi, "").toLowerCase() || "png";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${cleanExtension}`;
  const { error } = await supabaseClient.storage.from(BUCKET).upload(path, file, {
    cacheControl: "3600",
    upsert: false,
  });

  if (error) throw error;

  const { data } = supabaseClient.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

function requireCloud() {
  if (!supabaseClient) {
    throw new Error("云端连接未加载，请确认网络后刷新页面");
  }
}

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
  phoneDisplay.textContent = phoneValue || "\u00a0";
}

function renderHero() {
  const hero = document.querySelector(".hero");
  hero.style.backgroundImage = `linear-gradient(180deg, rgba(45, 36, 40, 0.28), rgba(45, 36, 40, 0.08)), url("${heroImage}")`;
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

function setStatus(message) {
  syncStatus.textContent = message;
  syncStatus.classList.toggle("online", cloudReady);
}

function handleError(error) {
  console.error(error);
  setStatus(`操作失败：${error.message || "请稍后重试"}`);
}
