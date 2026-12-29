// Section numbers are the same in index.html, style.css and script.js

// ===== 0. HELPERS AND SAVED DATA (used everywhere) =====
const $ = id => document.getElementById(id);                 // get element by id
const show = (id, list, html) => $(id).innerHTML = list.map(html).join(""); // list -> HTML
const load = (key, empty) => JSON.parse(localStorage.getItem(key)) || empty;
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const goToShop = () => $("shop").scrollIntoView();

let cart = load("cart", {});          // { "product name": quantity }
let wishlist = load("wishlist", []);  // ["product name", ...]
let wishOnly = false, discount = 0;

// ===== 2. NAVBAR: menu, dark mode, wishlist =====
const showWishCount = () => $("wishCount").textContent = wishlist.length;
showWishCount();

document.body.classList.toggle("dark", load("dark", false));
$("themeBtn").onclick = () => save("dark", document.body.classList.toggle("dark"));
$("menuBtn").onclick = () => $("menu").classList.toggle("open");
$("wishBtn").onclick = () => {
  wishOnly = !wishOnly;
  showProducts();
  toast(wishOnly ? "Showing wishlist" : "Showing all products");
  goToShop();
};

// ===== 3. CAROUSEL: auto slide, arrows and dots =====
let current = 0, timer;
const slides = $("track").children.length;

function goTo(n) {
  current = (n + slides) % slides;   // after the last slide, go back to the first
  $("track").style.transform = `translateX(-${current * 100}%)`;
  [...$("dots").children].forEach((dot, i) => dot.classList.toggle("active", i === current));
}
function autoPlay() {
  clearInterval(timer);
  timer = setInterval(() => goTo(current + 1), 4000);  // every 4 seconds
}
const move = n => { goTo(n); autoPlay(); };            // move and restart timer

for (let i = 0; i < slides; i++) {
  const dot = document.createElement("button");
  dot.ariaLabel = `Slide ${i + 1}`;
  dot.onclick = () => move(i);
  $("dots").append(dot);
}
$("prev").onclick = () => move(current - 1);
$("next").onclick = () => move(current + 1);
$("home").onmouseenter = () => clearInterval(timer);   // pause on mouse over
$("home").onmouseleave = autoPlay;
goTo(0);
autoPlay();

// ===== 4. SERVICES: [icon, title, text] =====
const infoCard = ([icon, title, text]) =>
  `<div class="box"><span class="icon">${icon}</span><h4>${title}</h4><small>${text}</small></div>`;

show("services", [
  ["🚚", "Free Shipping", "On all orders above ₹999"],
  ["🛡️", "Secure Payment", "100% safe & encrypted"],
  ["📦", "Easy Returns", "Hassle-free 7-day returns"],
  ["🎧", "24/7 Support", "We're always here to help"]
], infoCard);

// ===== 5. CATEGORIES: click a card to filter products =====
// [title, product count, filter value]
const categories = [
  ["Audio & Headphones", 45, "Audio"],
  ["Wearables", 30, "Wearables"],
  ["Accessories", 60, "Accessories"],
  ["View All", 120, ""]
];
show("categories", categories, ([name, count], i) =>
  `<div class="box category"><img src="images/cat${i + 1}.jpg" alt="${name}"><div><h4>${name}</h4><small>${count}+ Products →</small></div></div>`);

[...$("categories").children].forEach((box, i) => box.onclick = () => {
  $("category").value = categories[i][2];
  showProducts();
  goToShop();
});

// ===== 6. PRODUCTS: list, search, filter and sort =====
// [name, category, price, old price, rating]
const products = [
  ["AirPulse Headphones", "Audio", 2999, 3999, 4.8],
  ["BassBox Speaker", "Audio", 3499, 4999, 4.7],
  ["Studio Earbuds", "Audio", 1999, 2499, 4.6],
  ["Pulse Smartwatch", "Wearables", 4499, 5499, 4.7],
  ["Fitness Band Lite", "Wearables", 1299, 1799, 4.5],
  ["Vision Glasses", "Accessories", 1949, 2499, 4.6],
  ["FastCharge Cable", "Accessories", 399, 599, 4.7],
  ["PowerBank 20K", "Accessories", 1899, 2599, 4.6],
  ["Laptop Sleeve Pro", "Accessories", 1299, 1699, 4.7]
].map(([name, category, price, old, rating], i) =>
  ({ name, category, price, old, rating, img: `images/p${i + 1}.jpg` }));

const find = name => products.find(p => p.name === name);

function showProducts() {
  const text = $("search").value.toLowerCase();
  const category = $("category").value, sort = $("sort").value;
  $("priceText").textContent = $("price").value;

  // keep only products that match all filters
  const result = products.filter(p =>
    p.name.toLowerCase().includes(text) &&
    (!category || p.category === category) &&
    p.price <= $("price").value &&
    p.rating >= $("rating").value &&
    (!wishOnly || wishlist.includes(p.name))
  );
  if (sort) result.sort((a, b) => sort === "low" ? a.price - b.price : b.price - a.price);

  show("products", result, p => `
    <div class="box product" data-name="${p.name}">
      <button class="heart">${wishlist.includes(p.name) ? "❤️" : "🤍"}</button>
      <img src="${p.img}" alt="${p.name}">
      <h4>${p.name}</h4>
      <small>${p.category}</small><br>
      <span class="star">★★★★★</span> ${p.rating}<br>
      <b>₹${p.price}</b><del>₹${p.old}</del>
      <button class="btn add">🛒 Add to Cart</button>
      <button class="view">Quick view</button>
    </div>`);

  if (!result.length) $("products").innerHTML = "<p>No products found. Try changing the filters.</p>";
}
["search", "category", "price", "rating", "sort"].forEach(id => $(id).oninput = showProducts);
showProducts();

// Buttons on a product card: add to cart, wishlist, quick view
$("products").onclick = e => {
  const box = e.target.closest(".product");
  if (!box) return;
  const p = find(box.dataset.name);
  const clicked = cls => e.target.classList.contains(cls);

  if (clicked("add")) {
    changeQty(p.name, 1);
    toast(`${p.name} added to cart`);
  }
  if (clicked("heart")) {
    wishlist = wishlist.includes(p.name) ? wishlist.filter(n => n !== p.name) : [...wishlist, p.name];
    save("wishlist", wishlist);
    showWishCount();
    showProducts();
  }
  if (clicked("view")) quickView(p);
};

// ===== 7. OFFER BANNER: copy the code =====
$("copyBtn").onclick = () =>
  navigator.clipboard.writeText("NEXORA10").then(() => toast("Code copied"));

// ===== 9. WHY CHOOSE US (same card design as section 4) =====
show("why", [
  ["⚡", "Fast Delivery", "Quick delivery across India"],
  ["✅", "Quality Checked", "Every product is tested"],
  ["🏷️", "Fair Pricing", "Best value for gadgets"],
  ["💎", "Trusted Products", "Original, high-quality products"]
], infoCard);

// ===== 10. REVIEWS: [name, review] =====
show("reviewList", [
  ["Rohan Deshmukh", "The AirPulse headphones are amazing! Super sound and comfortable."],
  ["Aditi Patil", "Great battery life and really useful fitness features."],
  ["Saurabh More", "Fast delivery, secure packaging and genuine products."]
], ([name, text], i) =>
  `<div class="box review"><img src="images/u${i + 1}.jpg" alt="${name}"><span class="star">★★★★★</span><p>"${text}"</p><b>${name}</b> ✅ Verified Buyer</div>`);

// ===== 11. FAQ AND FORMS =====
// <details> opens and closes by itself, no extra code needed
$("faq").innerHTML += [
  ["How long does delivery take?", "Usually 3 to 5 working days."],
  ["Can I return a product?", "Yes, within 7 days."],
  ["Which payment methods are accepted?", "UPI, cards and net banking."],
  ["Are products covered by warranty?", "Yes, as per the product warranty."],
  ["How can I track my order?", "Use the tracking link sent to your email."]
].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join("");

document.querySelectorAll("form.box").forEach(form => form.onsubmit = e => {
  e.preventDefault();
  toast("Thank you! (demo, nothing is sent)");
  form.reset();
});

// ===== 13. CART: items, bill, coupon, checkout =====
function showCart() {
  const items = Object.entries(cart);
  let total = 0, count = 0;

  show("cartItems", items, ([name, qty]) => {
    const p = find(name);
    total += p.price * qty;
    count += qty;
    return `
    <div class="item" data-name="${name}">
      <img src="${p.img}" alt="">
      <div>${name}<br><b>₹${p.price * qty}</b></div>
      <button data-step="-1">−</button> ${qty} <button data-step="1">+</button>
    </div>`;
  });
  if (!items.length) $("cartItems").innerHTML = "<p>Your cart is empty. Add a product to start.</p>";

  const off = Math.round(total * discount);
  const shipping = total === 0 || total > 999 ? 0 : 99;
  $("bill").innerHTML = `<p>Subtotal: ₹${total}<br>Discount: ₹${off}<br>Shipping: ₹${shipping}</p><h3>Total: ₹${total - off + shipping}</h3>`;
  $("cartCount").textContent = count;
  save("cart", cart);
}

function changeQty(name, step) {
  cart[name] = (cart[name] || 0) + step;
  if (cart[name] <= 0) delete cart[name];
  showCart();
}

$("cartBtn").onclick = () => $("cart").classList.add("open");
document.querySelector(".close").onclick = () => $("cart").classList.remove("open");
$("cartItems").onclick = e => {
  const step = Number(e.target.dataset.step);   // +1 or -1
  if (step) changeQty(e.target.closest(".item").dataset.name, step);
};
$("applyBtn").onclick = () => {
  discount = $("coupon").value.trim().toUpperCase() === "NEXORA10" ? 0.1 : 0;
  toast(discount ? "10% discount applied" : "Invalid code. Try NEXORA10");
  showCart();
};
$("checkout").onclick = () => {
  if (!Object.keys(cart).length) return toast("Your cart is empty");
  cart = {};
  showCart();
  toast("Order placed (demo)");
};
showCart();

// ===== 14. POPUPS: quick view, message, back to top =====
function quickView(p) {
  $("modal").innerHTML = `<img src="${p.img}" alt="${p.name}"><h3>${p.name}</h3>
    <p>${p.category} | ★ ${p.rating} | ₹${p.price}</p>
    <form method="dialog"><button class="btn">Close</button></form>`;
  $("modal").showModal();
}
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  setTimeout(() => $("toast").classList.remove("show"), 2000);
}
window.onscroll = () => $("topBtn").style.display = scrollY > 400 ? "block" : "none";
$("topBtn").onclick = () => scrollTo(0, 0);