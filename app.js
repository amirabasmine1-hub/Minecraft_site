// ==========================================
// CRAFTORIA - MINECRAFT COMMUNITY WEBSITE
// Supabase Authentication + News + Marketplace
// ==========================================

// Configuration
const CONFIG = window.CRAFTORIA_CONFIG || {
  supabaseUrl: "",
  supabaseAnonKey: "",
  serverIp: "play.example.net"
};

const categories = [
  "اکانت ماینکرفت",
  "آیتم",
  "رنک",
  "خدمات سرور",
  "ساخت‌وساز",
  "اسکین",
  "سایر"
];

const $ = selector => document.querySelector(selector);

const toast = (message) => {
  const el = $("#toast");
  if (!el) {
    alert(message);
    return;
  }

  el.textContent = message;
  el.classList.add("show");

  setTimeout(() => el.classList.remove("show"), 3000);
};

let db = null;
let user = null;
let newsItems = [];
let products = [];
let authMode = "signup";

// Initialize Supabase
if (
  CONFIG.supabaseUrl &&
  CONFIG.supabaseAnonKey &&
  window.supabase
) {
  db = window.supabase.createClient(
    CONFIG.supabaseUrl,
    CONFIG.supabaseAnonKey
  );
}

// ==========================================
// MODALS
// ==========================================

function showModal(id) {
  $("#" + id)?.classList.add("open");
}

function closeModal(el) {
  el.closest(".modal")?.classList.remove("open");
}

document.querySelectorAll("[data-modal]").forEach(button => {
  button.addEventListener("click", () => {
    showModal(button.dataset.modal);
  });
});

document.querySelectorAll("[data-close]").forEach(button => {
  button.addEventListener("click", () => closeModal(button));
});

document.querySelectorAll(".modal").forEach(modal => {
  modal.addEventListener("click", event => {
    if (event.target === modal) {
      modal.classList.remove("open");
    }
  });
});

// ==========================================
// NAVIGATION
// ==========================================

$("#hamburger")?.addEventListener("click", () => {
  $("#nav")?.classList.toggle("open");
});

$("#nav")?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    $("#nav")?.classList.remove("open");
  });
});

if ($("#year")) {
  $("#year").textContent = new Date().getFullYear();
}

// ==========================================
// SERVER
// ==========================================

if ($("#serverIp")) {
  $("#serverIp").textContent =
    CONFIG.serverIp || "play.example.net";
}

$("#copyIp")?.addEventListener("click", () => {
  copyText($("#serverIp")?.textContent || "");
});

document.querySelectorAll("[data-copy]").forEach(button => {
  button.addEventListener("click", () => {
    copyText(button.dataset.copy);
  });
});

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    toast("با موفقیت کپی شد!");
  } catch {
    toast("کپی خودکار امکان‌پذیر نیست.");
  }
}

// ==========================================
// LOADING SCREEN
// ==========================================

let percentage = 0;

const loading = setInterval(() => {
  percentage = Math.min(100, percentage + 2);

  if ($("#loadbar")) {
    $("#loadbar").style.width = percentage + "%";
  }

  if ($("#loadpct")) {
    $("#loadpct").textContent = percentage + "%";
  }

  if (percentage >= 100) {
    clearInterval(loading);

    setTimeout(() => {
      $("#loader")?.classList.add("hide");
    }, 180);
  }
}, 100);

// ==========================================
// SECURITY HELPERS
// ==========================================

function safe(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function money(value) {
  return new Intl.NumberFormat("fa-IR")
    .format(Number(value) || 0) + " تومان";
}

// ==========================================
// NEWS
// ==========================================

function renderNews(list) {
  const grid = $("#newsGrid");
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state">
        هنوز خبر تأییدشده‌ای منتشر نشده است.
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(news => `
    <article class="content-card">

      <div class="card-image">
        ${
          news.image_url
            ? `<img loading="lazy"
                src="${safe(news.image_url)}"
                alt="">`
            : "▦"
        }
      </div>

      <div class="card-body">

        <div class="card-meta">
          <span>${safe(news.category || "خبر")}</span>

          <span>
            ${new Date(
              news.published_at || news.created_at
            ).toLocaleDateString("fa-IR")}
          </span>
        </div>

        <h3>${safe(news.title)}</h3>

        <p>${safe(news.description)}</p>

        <a
          class="source-link"
          href="${safe(news.source_url)}"
          target="_blank"
          rel="noopener noreferrer">
          مشاهده منبع ↗
        </a>

      </div>
    </article>
  `).join("");
}

function renderCategories() {
  const container = $("#newsCats");
  if (!container) return;

  const cats = [
    ...new Set(newsItems.map(item => item.category).filter(Boolean))
  ];

  container.innerHTML = `
    <button class="chip selected" data-cat="all">همه</button>
    ${cats.map(category => `
      <button class="chip" data-cat="${safe(category)}">
        ${safe(category)}
      </button>
    `).join("")}
  `;

  container.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      container.querySelector(".selected")
        ?.classList.remove("selected");

      button.classList.add("selected");

      filterNews(button.dataset.cat);
    });
  });
}

function filterNews(category = "all") {
  const query = ($("#newsSearch")?.value || "")
    .trim()
    .toLowerCase();

  const filtered = newsItems.filter(news => {
    const matchesCategory =
      category === "all" || news.category === category;

    const matchesSearch =
      `${news.title} ${news.description}`
        .toLowerCase()
        .includes(query);

    return matchesCategory && matchesSearch;
  });

  renderNews(filtered);
}

$("#newsSearch")?.addEventListener("input", () => {
  filterNews($("#newsCats .selected")?.dataset.cat || "all");
});

// ==========================================
// MARKETPLACE
// ==========================================

function renderProducts(list) {
  const grid = $("#productGrid");
  if (!grid) return;

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state">
        فعلاً آگهی فعالی وجود ندارد.
        اولین آگهی را ثبت کنید!
      </div>
    `;
    return;
  }

  grid.innerHTML = list.map(product => `
    <article class="content-card">

      <div class="card-image">
        ${
          product.image_url
            ? `<img loading="lazy"
                src="${safe(product.image_url)}"
                alt="">`
            : "▣"
        }
      </div>

      <div class="card-body">

        <div class="card-meta">
          <span>
            ${safe(product.categories?.name || "محصول")}
          </span>

          <span>
            ${product.status === "available" ? "موجود" : "ناموجود"}
          </span>
        </div>

        <h3>${safe(product.title)}</h3>

        <p>${safe(product.description)}</p>

        <div class="product-price">
          ${money(product.price_toman)}
        </div>

        <div class="seller">
          فروشنده:
          ${safe(product.profiles?.display_name || "کاربر ماینکرفت")}
        </div>

        ${
          product.owner_id === user?.id
            ? `<button class="chip"
                data-delete="${safe(product.id)}">
                حذف آگهی من
              </button>`
            : ""
        }

      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-delete]").forEach(button => {
    button.addEventListener("click", () => {
      deleteProduct(button.dataset.delete);
    });
  });
}

function filterProducts() {
  const query = ($("#productSearch")?.value || "")
    .toLowerCase();

  const category = $("#productCat")?.value || "all";

  const filtered = products.filter(product => {
    const matchesCategory =
      category === "all" ||
      Number(product.category_id) === Number(category);

    const matchesSearch =
      `${product.title} ${product.description}`
        .toLowerCase()
        .includes(query);

    return matchesCategory && matchesSearch;
  });

  renderProducts(filtered);
}

$("#productSearch")?.addEventListener("input", filterProducts);
$("#productCat")?.addEventListener("change", filterProducts);

function fillCategories() {
  const options = categories.map((category, index) => `
    <option value="${index + 1}">
      ${category}
    </option>
  `).join("");

  $("#productCat")?.insertAdjacentHTML("beforeend", options);

  if ($("#pCategory")) {
    $("#pCategory").innerHTML = options;
  }
}

// ==========================================
// DATABASE CONNECTION
// ==========================================

async function loadData() {

  if (!db) {
    if ($("#newsGrid")) {
      $("#newsGrid").innerHTML =
        '<div class="empty-state">اتصال Supabase تنظیم نشده است.</div>';
    }

    if ($("#productGrid")) {
      $("#productGrid").innerHTML =
        '<div class="empty-state">اتصال دیتابیس برقرار نیست.</div>';
    }

    return;
  }

  try {

    const authResult = await db.auth.getUser();

    user = authResult.data?.user || null;

    // Load news
    const newsResult = await db
      .from("news")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false })
      .limit(30);

    if (newsResult.error) {
      console.error("News error:", newsResult.error);
      toast("خطا در دریافت اخبار");
    } else {
      newsItems = newsResult.data || [];
      renderCategories();
      filterNews();
    }

    // Load products
    const productsResult = await db
      .from("products")
      .select(`
        *,
        categories(name),
        profiles(display_name)
      `)
      .eq("status", "available")
      .order("created_at", { ascending: false })
      .limit(60);

    if (productsResult.error) {
      console.error("Products error:", productsResult.error);
      toast("خطا در دریافت محصولات");
    } else {
      products = productsResult.data || [];
      filterProducts();
    }

  } catch (error) {
    console.error("Database error:", error);
    toast("ارتباط با دیتابیس برقرار نشد.");
  }
}

// ==========================================
// AUTHENTICATION - SIGN UP / LOGIN
// ==========================================

const authForm = $("#authForm");

function getAuthPassword() {
  return $("#authPassword") ||
    authForm?.querySelector('input[type="password"]');
}

// Optional login/signup mode buttons.
// Add data-auth-mode="login" or data-auth-mode="signup"
// to buttons in your HTML if you have them.

document.querySelectorAll("[data-auth-mode]").forEach(button => {
  button.addEventListener("click", () => {
    authMode = button.dataset.authMode;

    toast(
      authMode === "signup"
        ? "حالت ثبت‌نام انتخاب شد."
        : "حالت ورود انتخاب شد."
    );
  });
});

async function ensureLogin() {
  if (user) return true;

  showModal("authModal");
  toast("برای ادامه ابتدا وارد حساب خود شوید.");

  return false;
}

if (authForm) {

  authForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (!db) {
      toast("اتصال Supabase تنظیم نشده است.");
      return;
    }

    const email = $("#authEmail")?.value.trim();
    const password = getAuthPassword()?.value;

    if (!email || !password) {
      toast("ایمیل و رمز عبور را وارد کنید.");
      return;
    }

    if (password.length < 6) {
      toast("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast("ایمیل واردشده معتبر نیست.");
      return;
    }

    const submitButton = event.submitter ||
      authForm.querySelector('[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.dataset.oldText = submitButton.textContent;
      submitButton.textContent = "لطفاً صبر کنید...";
    }

    try {

      let result;

      if (authMode === "signup") {

        // REGISTER NEW USER

        result = await db.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              location.origin + location.pathname
          }
        });

        if (result.error) {
          throw result.error;
        }

        if (result.data.session) {
          user = result.data.user;

          toast("ثبت‌نام موفق بود! خوش آمدید 🎉");

          $("#authModal")?.classList.remove("open");

          await loadData();

        } else {
          toast(
            "ثبت‌نام انجام شد! ایمیل خود را برای تأیید حساب بررسی کنید."
          );
        }

      } else {

        // LOGIN EXISTING USER

        result = await db.auth.signInWithPassword({
          email,
          password
        });

        if (result.error) {
          throw result.error;
        }

        user = result.data.user;

        toast("با موفقیت وارد حساب شدید! 🎉");

        $("#authModal")?.classList.remove("open");

        await loadData();
      }

    } catch (error) {

      console.error("Authentication error:", error);

      const message = error.message || "";

      if (
        message.includes("User already registered") ||
        message.includes("already been registered")
      ) {
        toast("این ایمیل قبلاً ثبت‌نام کرده است؛ وارد حساب شوید.");
      } else if (
        message.includes("Invalid login credentials")
      ) {
        toast("ایمیل یا رمز عبور اشتباه است.");
      } else if (
        message.includes("Email not confirmed")
      ) {
        toast("ابتدا ایمیل خود را تأیید کنید.");
      } else if (
        message.includes("Password should be")
      ) {
        toast("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      } else {
        toast("خطا: " + message);
      }

    } finally {

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent =
          submitButton.dataset.oldText || "ورود / ثبت‌نام";
      }

    }

  });

}

// ==========================================
// AUTH SESSION MANAGEMENT
// ==========================================

if (db) {

  db.auth.onAuthStateChange((event, session) => {

    user = session?.user || null;

    if (event === "SIGNED_IN") {
      console.log("User signed in:", user?.email);
    }

    if (event === "SIGNED_OUT") {
      user = null;
      toast("از حساب خود خارج شدید.");
    }

  });

}

// ==========================================
// MARKETPLACE - ADD PRODUCT
// ==========================================

$("#newProduct")?.addEventListener("click", async () => {

  if (!db) {
    toast("اتصال دیتابیس تنظیم نشده است.");
    return;
  }

  if (await ensureLogin()) {
    showModal("productModal");
  }

});

$("#productForm")?.addEventListener("submit", async event => {

  event.preventDefault();

  if (!db) {
    toast("اتصال دیتابیس برقرار نیست.");
    return;
  }

  if (!(await ensureLogin())) return;

  const payload = {
    owner_id: user.id,

    title: $("#pTitle")?.value.trim(),

    description: $("#pDesc")?.value.trim(),

    price_toman: Number($("#pPrice")?.value),

    category_id: Number($("#pCategory")?.value),

    image_url: $("#pImage")?.value.trim() || null,

    status: "available"
  };

  if (
    !payload.title ||
    !payload.description ||
    !Number.isFinite(payload.price_toman) ||
    payload.price_toman < 0
  ) {
    toast("اطلاعات آگهی را کامل و صحیح وارد کنید.");
    return;
  }

  const { error } = await db
    .from("products")
    .insert(payload);

  if (error) {
    console.error(error);
    toast("ثبت آگهی ناموفق بود: " + error.message);
  } else {

    toast("آگهی با موفقیت ثبت شد! 🎉");

    $("#productModal")?.classList.remove("open");

    event.target.reset();

    await loadData();

  }

});

// ==========================================
// MARKETPLACE - DELETE PRODUCT
// ==========================================

async function deleteProduct(id) {

  if (!db || !user) {
    toast("ابتدا وارد حساب شوید.");
    return;
  }

  if (!confirm("آیا از حذف آگهی خود مطمئن هستید؟")) {
    return;
  }

  const { error } = await db
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {

    console.error(error);
    toast("حذف آگهی ناموفق بود: " + error.message);

  } else {

    toast("آگهی حذف شد.");

    await loadData();

  }

}

// ==========================================
// INITIALIZE WEBSITE
// ==========================================

fillCategories();

loadData();
