// --- State ---
const state = {
  products: [],
  filtered: [],
  cart: {}, // productId -> {product, qty}
  balance: Number(localStorage.getItem("ss_balance")) || 1000,
  coupon: null,
  banners: [
    "/Assets/R-03.jpg",
    "/Assets/R-02.jpg",
    "/Assets/R.jpg",
    "/Assets/f-01.webp",
  ],
  bannerIndex: 0,
  reviews: [
    {
      name: "Arafat",
      comment: "Great selection and fast delivery!",
      rating: 5,
      date: "2025-09-12",
    },
    {
      name: "Tanvir",
      comment: "Nice prices. Will buy again.",
      rating: 4,
      date: "2025-08-20",
    },
    {
      name: "Zareen",
      comment: "Packaging could be better.",
      rating: 4.5,
      date: "2025-07-18",
    },
    {
      name: "Tasnim",
      comment: "Satisfying Product.",
      rating: 5,
      date: "2025-05-18",
    },
  ],
  reviewIndex: 0,
};

// --- DOM refs ---
const balanceEl = document.getElementById("balance");
const addMoneyBtn = document.getElementById("addMoneyBtn");
const productGrid = document.getElementById("productGrid");
const cartToggle = document.getElementById("cartToggle");
const cartPanel = document.getElementById("cartPanel");
const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const subtotalEl = document.getElementById("subtotal");
const deliveryEl = document.getElementById("delivery");
const shippingEl = document.getElementById("shipping");
const discountEl = document.getElementById("discount");
const totalEl = document.getElementById("total");
const applyCouponBtn = document.getElementById("applyCoupon");
const couponInput = document.getElementById("coupon");
const checkoutBtn = document.getElementById("checkoutBtn");
const clearCartBtn = document.getElementById("clearCart");
const closeCart = document.getElementById("closeCart");
const banner = document.getElementById("banner");
const prevBanner = document.getElementById("prevBanner");
const nextBanner = document.getElementById("nextBanner");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const reviewCarousel = document.getElementById("reviewCarousel");
const prevReview = document.getElementById("prevReview");
const nextReview = document.getElementById("nextReview");
const contactForm = document.getElementById("contactForm");
const yearEl = document.getElementById("year");

yearEl.textContent = new Date().getFullYear();

// --- Init ---
function init() {
  renderBalance();
  fetchProducts();
  renderBanner();
  startBannerAuto();
  renderReviews();
  startReviewAuto();
  attachEvents();
}

// --- Products ---
async function fetchProducts() {
  try {
    const res = await fetch("https://fakestoreapi.com/products");
    const data = await res.json();
    state.products = data;
    state.filtered = data.slice();
    renderProducts(state.filtered);
  } catch (err) {
    console.error("Failed to fetch products, using fallback", err);
    // fallback sample
    state.products = [
      {
        id: 101,
        title: "Strawberry Perfume",
        price: 499,
        image: "./Assets/R-1.jpg",
        rating: { rate: 4.5, count: 10 },
      },
    ];
    state.filtered = state.products.slice();
    renderProducts(state.filtered);
  }
}

function renderProducts(list) {
  productGrid.innerHTML = "";
  list.forEach((p) => {
    const card = document.createElement("div");
    card.className = "bg-white rounded-lg p-4 shadow-sm flex flex-col";
    card.innerHTML = `
          <img src="${p.image}" alt="${escapeHtml(
      p.title
    )}" class="h-44 object-contain w-full mb-3" />
          <h3 class="font-semibold text-sm mb-1">${escapeHtml(p.title)}</h3>
          <div class="flex items-center justify-between mt-auto">
            <div>
              <div class="font-bold">BDT ${p.price}</div>
              <div class="text-xs text-gray-500">Rating: ${
                p.rating?.rate ?? "N/A"
              }</div>
            </div>
            <button data-id="${
              p.id
            }" class="addBtn px-3 py-2 bg-indigo-600 text-white rounded">Add</button>
          </div>
        `;
    productGrid.appendChild(card);
  });
  // attach add buttons
  document.querySelectorAll(".addBtn").forEach((b) =>
    b.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      const product = state.products.find((x) => String(x.id) === String(id));
      addToCart(product);
    })
  );
}

// --- Cart logic ---
function addToCart(product) {
  if (!product) return;
  const id = product.id;
  if (!state.cart[id]) state.cart[id] = { product, qty: 0 };
  state.cart[id].qty++;
  // Check balance
  const totals = calculateTotals();
  if (totals.total > state.balance) {
    // revert
    state.cart[id].qty--;
    if (state.cart[id].qty === 0) delete state.cart[id];
    alert("Warning: total exceeds your balance. Add money or remove items.");
    return;
  }
  renderCart();
}

function removeFromCart(id) {
  if (!state.cart[id]) return;
  state.cart[id].qty--;
  if (state.cart[id].qty <= 0) delete state.cart[id];
  renderCart();
}

function clearCart() {
  state.cart = {};
  renderCart();
}

function renderCart() {
  cartItems.innerHTML = "";
  const keys = Object.keys(state.cart);
  let count = 0;
  keys.forEach((k) => {
    const item = state.cart[k];
    count += item.qty;
    const div = document.createElement("div");
    div.className = "flex items-center gap-3";
    div.innerHTML = `
          <img src="${item.product.image}" class="w-12 h-12 object-contain" />
          <div class="flex-1">
            <div class="text-sm font-semibold">${escapeHtml(
              item.product.title
            )}</div>
            <div class="text-xs">BDT ${item.product.price} × ${item.qty}</div>
          </div>
          <div class="flex flex-col gap-1">
            <button class="px-2 py-1 border rounded increase" data-id="${k}">+</button>
            <button class="px-2 py-1 border rounded decrease" data-id="${k}">-</button>
          </div>
        `;
    cartItems.appendChild(div);
  });
  cartCount.textContent = count;

  // attach inc/dec
  document.querySelectorAll(".increase").forEach((b) =>
    b.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      state.cart[id].qty++;
      // check balance
      const totals = calculateTotals();
      if (totals.total > state.balance) {
        state.cart[id].qty--;
        alert("Exceeds balance");
        return;
      }
      renderCart();
    })
  );
  document.querySelectorAll(".decrease").forEach((b) =>
    b.addEventListener("click", (e) => {
      const id = e.currentTarget.dataset.id;
      removeFromCart(id);
    })
  );

  // totals
  const totals = calculateTotals();
  subtotalEl.textContent = `BDT ${totals.subtotal}`;
  deliveryEl.textContent = `BDT ${totals.delivery}`;
  shippingEl.textContent = `BDT ${totals.shipping}`;
  discountEl.textContent = `BDT ${totals.discount}`;
  totalEl.textContent = `BDT ${totals.total}`;
}

function calculateTotals() {
  let subtotal = 0;
  Object.values(state.cart).forEach((i) => {
    subtotal += i.product.price * i.qty;
  });
  const delivery = subtotal > 0 ? 50 : 0; // example rules
  const shipping = subtotal > 0 ? 30 : 0;
  let discount = 0;
  if (state.coupon === "SMART10") discount = Math.round(subtotal * 0.1);
  const total = Math.max(
    0,
    Math.round(subtotal + delivery + shipping - discount)
  );
  return { subtotal, delivery, shipping, discount, total };
}

// --- Balance ---
function renderBalance() {
  balanceEl.textContent = `BDT ${state.balance}`;
  localStorage.setItem("ss_balance", state.balance);
}

addMoneyBtn.addEventListener("click", () => {
  state.balance += 1000;
  renderBalance();
  alert("BDT 1000 added to your balance");
});

// --- Coupon ---
applyCouponBtn.addEventListener("click", () => {
  const code = (couponInput.value || "").trim().toUpperCase();
  if (code === "SMART10") {
    state.coupon = "SMART10";
    alert("Coupon SMART10 applied: 10% off on subtotal");
  } else {
    state.coupon = null;
    alert("Invalid coupon");
  }
  renderCart();
});

checkoutBtn.addEventListener("click", () => {
  const totals = calculateTotals();
  if (totals.total === 0) {
    alert("Cart is empty");
    return;
  }
  if (totals.total > state.balance) {
    alert("Insufficient balance");
    return;
  }
  // proceed
  state.balance -= totals.total;
  state.cart = {};
  state.coupon = null;
  couponInput.value = "";
  renderBalance();
  renderCart();
  alert("Checkout successful!");
});

clearCartBtn.addEventListener("click", () => {
  clearCart();
});
closeCart.addEventListener("click", () => cartPanel.classList.add("hidden"));

cartToggle.addEventListener("click", () =>
  cartPanel.classList.toggle("hidden")
);

// --- Banner ---
function renderBanner() {
  banner.innerHTML = "";
  const img = document.createElement("img");
  img.src = state.banners[state.bannerIndex];
  img.className = "w-full h-64 md:h-80 object-cover";
  banner.appendChild(img);
}
prevBanner.addEventListener("click", () => {
  state.bannerIndex =
    (state.bannerIndex - 1 + state.banners.length) % state.banners.length;
  renderBanner();
});
nextBanner.addEventListener("click", () => {
  state.bannerIndex = (state.bannerIndex + 1) % state.banners.length;
  renderBanner();
});

let bannerTimer;
function startBannerAuto() {
  bannerTimer = setInterval(() => {
    state.bannerIndex = (state.bannerIndex + 1) % state.banners.length;
    renderBanner();
  }, 4000);
  banner.addEventListener("mouseenter", () => clearInterval(bannerTimer));
  banner.addEventListener("mouseleave", startBannerAuto);
}

// --- Reviews carousel ---
function renderReviews() {
  reviewCarousel.innerHTML = "";
  const r = state.reviews[state.reviewIndex];
  const div = document.createElement("div");
  div.innerHTML = `
        <div class="flex h-full items-center gap-4">
          <div class="flex-1">
            <div class="font-semibold">${escapeHtml(
              r.name
            )} <span class="text-sm text-gray-500">(${r.date})</span></div>
            <div class="text-sm mt-2">${escapeHtml(r.comment)}</div>
            <div class="text-xs mt-2">Rating: ${r.rating}/5</div>
          </div>
        </div>
      `;
  reviewCarousel.appendChild(div);
}
prevReview.addEventListener("click", () => {
  state.reviewIndex =
    (state.reviewIndex - 1 + state.reviews.length) % state.reviews.length;
  renderReviews();
});
nextReview.addEventListener("click", () => {
  state.reviewIndex = (state.reviewIndex + 1) % state.reviews.length;
  renderReviews();
});

let reviewTimer;
function startReviewAuto() {
  reviewTimer = setInterval(() => {
    state.reviewIndex = (state.reviewIndex + 1) % state.reviews.length;
    renderReviews();
  }, 6000);
}

// --- Search & Sort ---
searchInput.addEventListener("input", (e) => {
  const q = e.target.value.toLowerCase();
  state.filtered = state.products.filter((p) =>
    p.title.toLowerCase().includes(q)
  );
  if (sortSelect.value) applySort();
  renderProducts(state.filtered);
});
sortSelect.addEventListener("change", () => {
  applySort();
  renderProducts(state.filtered);
});

function applySort() {
  const v = sortSelect.value;
  if (v === "low") state.filtered.sort((a, b) => a.price - b.price);
  else if (v === "high") state.filtered.sort((a, b) => b.price - a.price);
  else state.filtered = state.filtered.slice();
}

// --- Contact form ---
contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("cname").value;
  const email = document.getElementById("cemail").value;
  const msg = document.getElementById("cmessage").value;
  // basic validation
  if (!name || !email || !msg) {
    alert("Please fill all fields");
    return;
  }
  alert("Thank you, " + name + "! We received your message.");
  contactForm.reset();
});

// --- Utilities & Events ---
function escapeHtml(str) {
  return String(str).replace(
    /[&<>'"]/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[
        c
      ])
  );
}

function attachEvents() {
  document
    .getElementById("menuBtn")
    .addEventListener("click", () =>
      document.getElementById("mobileNav").classList.toggle("hidden")
    );

  // basic active link highlighting
  document.querySelectorAll(".nav-item").forEach((a) =>
    a.addEventListener("click", (ev) => {
      document
        .querySelectorAll(".nav-item")
        .forEach((x) => x.classList.remove("bg-indigo-50", "text-indigo-600"));
      ev.currentTarget.classList.add("bg-indigo-50", "text-indigo-600");
    })
  );

}

// --- Helpers for debugging ---
window.ss_state = state;

// start app
init();
