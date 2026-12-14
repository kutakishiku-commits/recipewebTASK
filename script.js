const CATEGORIES = ["все", "мотивация", "любовь", "жизнь", "успех", "философия"];

// База цитат по категориям (используется для цитаты дня, поиска и резерва)
const LOCAL_QUOTES = [
  { text: "Делай сегодня то, что другие не хотят — завтра будешь жить так, как другие не могут.", author: "Джаред Лето", category: "мотивация" },
  { text: "Единственный способ делать великие дела — любить то, что вы делаете.", author: "Стив Джобс", category: "мотивация" },
  { text: "Любовь — это когда счастье другого человека важнее твоего собственного.", author: "Джексон Браун", category: "любовь" },
  { text: "Любить — значит видеть человека таким, каким его задумал Бог.", author: "Фёдор Достоевский", category: "любовь" },
  { text: "Жизнь — это то, что с тобой происходит, пока ты строишь планы.", author: "Джон Леннон", category: "жизнь" },
  { text: "Смысл жизни в том, чтобы найти свой дар. Цель жизни — отдать его.", author: "Пабло Пикассо", category: "жизнь" },
  { text: "Успех — это движение от неудачи к неудаче без потери энтузиазма.", author: "Уинстон Черчилль", category: "успех" },
  { text: "Секрет успеха в том, чтобы начать.", author: "Марк Твен", category: "успех" },
  { text: "Я знаю только то, что ничего не знаю.", author: "Сократ", category: "философия" },
  { text: "Тот, кто имеет зачем жить, может вынести почти любое как.", author: "Фридрих Ницше", category: "философия" }
];

let selectedCategory = "все";
let currentQuote = LOCAL_QUOTES[0];
let apiQuotes = [...LOCAL_QUOTES];
let searchMatches = [];
let favorites = JSON.parse(localStorage.getItem("favoriteQuotes")) || [];

// 6. Цитата дня (обновляется автоматически при смене календарного дня)
function initDailyQuote() {
  const today = new Date().toISOString().slice(0, 10);
  document.getElementById("dailyDate").textContent = new Date().toLocaleDateString("ru-RU");

  const saved = JSON.parse(localStorage.getItem("dailyQuote"));
  if (saved && saved.date === today) {
    showDaily(saved.quote);
    return;
  }

  // Выбираем уникальную цитату на основе текущей даты
  const dayHash = today.split("-").reduce((sum, part) => sum + Number(part), 0);
  const quote = LOCAL_QUOTES[dayHash % LOCAL_QUOTES.length];

  localStorage.setItem("dailyQuote", JSON.stringify({ date: today, quote }));
  showDaily(quote);
}

function showDaily(quote) {
  document.getElementById("dailyText").textContent = `«${quote.text}»`;
  document.getElementById("dailyAuthor").textContent = `— ${quote.author}`;
}

// 2. Отрисовка кнопок категорий
function renderCategories() {
  const container = document.getElementById("categories");
  container.innerHTML = CATEGORIES.map(
    (cat) => `
      <button class="cat-btn ${cat === selectedCategory ? "active" : ""}" onclick="selectCategory('${cat}')">
        ${cat}
      </button>`
  ).join("");
}

function selectCategory(cat) {
  selectedCategory = cat;
  renderCategories();
  getRandomQuote();
}

// Загрузка пула цитат из API для поиска и фильтрации
async function preloadApiQuotes() {
  try {
    const res = await fetch("https://dummyjson.com/quotes?limit=50");
    const data = await res.json();
    const realCats = CATEGORIES.slice(1);

    const mapped = data.quotes.map((item, idx) => ({
      text: item.quote,
      author: item.author,
      category: realCats[idx % realCats.length]
    }));

    apiQuotes = [...LOCAL_QUOTES, ...mapped];
  } catch {
    apiQuotes = [...LOCAL_QUOTES];
  }
}

// 1. Получение случайной цитаты через API
async function getRandomQuote() {
  if (selectedCategory === "все") {
    try {
      const res = await fetch("https://dummyjson.com/quotes/random");
      const data = await res.json();
      const realCats = CATEGORIES.slice(1);
      currentQuote = {
        text: data.quote,
        author: data.author,
        category: realCats[data.id % realCats.length]
      };
      renderCurrentQuote();
      return;
    } catch {
      // Если нет сети — берём из локального списка
    }
  }

  const filtered =
    selectedCategory === "все"
      ? apiQuotes
      : apiQuotes.filter((q) => q.category === selectedCategory);

  currentQuote = filtered[Math.floor(Math.random() * filtered.length)];
  renderCurrentQuote();
}

function renderCurrentQuote() {
  document.getElementById("quoteCategory").textContent = currentQuote.category;
  document.getElementById("quoteText").textContent = `«${currentQuote.text}»`;
  document.getElementById("quoteAuthor").textContent = `— ${currentQuote.author}`;
}

// 3. Избранные цитаты (LocalStorage)
function addToFavorites(quote = currentQuote) {
  const exists = favorites.some((item) => item.text === quote.text);
  if (exists) {
    alert("Эта цитата уже в избранном!");
    return;
  }

  favorites.unshift(quote);
  localStorage.setItem("favoriteQuotes", JSON.stringify(favorites));
  renderFavorites();
}

function removeFavorite(index) {
  favorites.splice(index, 1);
  localStorage.setItem("favoriteQuotes", JSON.stringify(favorites));
  renderFavorites();
}

function renderFavorites() {
  const list = document.getElementById("favoritesList");
  if (favorites.length === 0) {
    list.innerHTML = `<p class="muted">Избранных цитат пока нет.</p>`;
    return;
  }

  list.innerHTML = favorites
    .map(
      (item, index) => `
      <div class="list-item">
        <div>
          <span class="tag">${item.category}</span>
          <p style="margin: 8px 0 4px;">«${item.text}»</p>
          <b>— ${item.author}</b>
        </div>
        <button class="del-btn" onclick="removeFavorite(${index})" title="Удалить">✕</button>
      </div>`
    )
    .join("");
}

// 4. Поиск по автору или ключевому слову
function handleSearch(query) {
  const box = document.getElementById("searchResults");
  const text = query.trim().toLowerCase();

  if (!text) {
    box.innerHTML = "";
    return;
  }

  searchMatches = apiQuotes.filter(
    (q) =>
      q.text.toLowerCase().includes(text) ||
      q.author.toLowerCase().includes(text)
  );

  if (searchMatches.length === 0) {
    box.innerHTML = `<p class="muted">Ничего не найдено.</p>`;
    return;
  }

  box.innerHTML = searchMatches
    .slice(0, 10)
    .map(
      (item, idx) => `
      <div class="list-item">
        <div>
          <p style="margin: 0 0 4px;">«${item.text}»</p>
          <b>— ${item.author}</b> <span class="muted">(${item.category})</span>
        </div>
        <button onclick="addToFavorites(searchMatches[${idx}])" title="В избранное">★</button>
      </div>`
    )
    .join("");
}

// 5. Копирование и отправка в соцсети / мессенджеры
function copyCurrentQuote() {
  const formatted = `«${currentQuote.text}» — ${currentQuote.author}`;
  navigator.clipboard.writeText(formatted);
  const btn = document.getElementById("copyBtn");
  btn.textContent = "Скопировано ✓";
  setTimeout(() => (btn.textContent = "Копировать"), 1500);
}

function shareQuote(platform) {
  const text = encodeURIComponent(`«${currentQuote.text}» — ${currentQuote.author}`);
  const urls = {
    tg: `https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${text}`,
    wa: `https://api.whatsapp.com/send?text=${text}`,
    vk: `https://vk.com/share.php?title=${text}`
  };
  window.open(urls[platform], "_blank");
}

// События и запуск
document.getElementById("newQuoteBtn").addEventListener("click", getRandomQuote);
document.getElementById("favBtn").addEventListener("click", () => addToFavorites(currentQuote));
document.getElementById("copyBtn").addEventListener("click", copyCurrentQuote);
document.getElementById("searchInput").addEventListener("input", (e) => handleSearch(e.target.value));

initDailyQuote();
renderCategories();
renderFavorites();
preloadApiQuotes();
getRandomQuote();