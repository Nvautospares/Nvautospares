const ownerNumber = "9449830915";
const ownerEmails = ["nvspares@gmail.com", "nvautomobiles@yahoo.com"];
const paymentNumber = "9448061920";

const allProducts = Array.isArray(CATALOG) ? CATALOG : [];
const cart = new Map();

const productList = document.getElementById("productList");
const searchBox = document.getElementById("searchBox");
const loadMoreBtn = document.getElementById("loadMoreBtn");
const catalogCount = document.getElementById("catalogCount");
const invoiceWrap = document.getElementById("invoiceWrap");
const orderForm = document.getElementById("orderForm");

let filtered = [...allProducts];
let visibleCount = 60;

function inr(n) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(n || 0));
}

function renderCatalog() {
  const shown = filtered.slice(0, visibleCount);
  catalogCount.textContent = `${shown.length} shown of ${filtered.length} items`;
  productList.innerHTML = shown.map((p, i) => `
    <article class="card">
      <h4>${p.name}</h4>
      <p class="meta">Code: ${p.code}</p>
      <p class="meta">MRP: ${inr(p.mrp)} | GST: ${p.gstRate}%</p>
      <p class="meta">HSN: ${p.hsn || "-"} | Unit: ${p.unit || "-"}</p>
      <div class="row">
        <button type="button" onclick="addToCart(${i})">Add</button>
        <button type="button" onclick="removeFromCart(${i})">Remove</button>
      </div>
    </article>
  `).join("");

  loadMoreBtn.style.display = visibleCount >= filtered.length ? "none" : "inline-block";
}

function addToCart(filteredIndex) {
  const item = filtered[filteredIndex];
  if (!item) return;
  const key = item.code;
  const current = cart.get(key) || { ...item, qty: 0 };
  current.qty += 1;
  cart.set(key, current);
  renderInvoice();
}

function removeFromCart(filteredIndex) {
  const item = filtered[filteredIndex];
  if (!item) return;
  const key = item.code;
  const current = cart.get(key);
  if (!current) return;
  current.qty -= 1;
  if (current.qty <= 0) cart.delete(key);
  else cart.set(key, current);
  renderInvoice();
}

function getTotals() {
  const lines = Array.from(cart.values()).map((item) => {
    const base = Number(item.mrp) * item.qty;
    const gst = base * (Number(item.gstRate) / 100);
    return { ...item, base, gst, total: base + gst };
  });
  const subtotal = lines.reduce((a, b) => a + b.base, 0);
  const gstTotal = lines.reduce((a, b) => a + b.gst, 0);
  return { lines, subtotal, gstTotal, grandTotal: subtotal + gstTotal };
}

function renderInvoice(customer = null) {
  const { lines, subtotal, gstTotal, grandTotal } = getTotals();
  if (!lines.length) {
    invoiceWrap.innerHTML = `<div class="invoice-box"><strong>Cart is empty.</strong> Add items from catalog.</div>`;
    return;
  }

  const customerHtml = customer ? `
    <p><strong>Name:</strong> ${customer.name}</p>
    <p><strong>Phone:</strong> ${customer.number}</p>
    <p><strong>GSTIN:</strong> ${customer.gstin}</p>
    <p><strong>Address:</strong> ${customer.address}</p>
    <p><strong>Email:</strong> ${customer.email}</p>
    <p><strong>Transport:</strong> ${customer.transport}</p>
  ` : `<p>Fill customer form to generate send-ready notifications.</p>`;

  invoiceWrap.innerHTML = `
    <div class="invoice-box" contenteditable="true">
      <h4>NV Automobiles - GST Order Invoice (Owner Editable)</h4>
      <p><strong>Date:</strong> ${new Date().toLocaleString("en-IN")}</p>
      ${customerHtml}
      <table class="invoice-table">
        <thead><tr><th>Code</th><th>Item</th><th>Qty</th><th>Base</th><th>GST</th><th>Total</th></tr></thead>
        <tbody>
          ${lines.map((l) => `<tr><td>${l.code}</td><td>${l.name}</td><td>${l.qty}</td><td>${inr(l.base)}</td><td>${inr(l.gst)} (${l.gstRate}%)</td><td>${inr(l.total)}</td></tr>`).join("")}
        </tbody>
      </table>
      <p><strong>Subtotal:</strong> ${inr(subtotal)}</p>
      <p><strong>Total GST:</strong> ${inr(gstTotal)}</p>
      <p><strong>Grand Total:</strong> ${inr(grandTotal)}</p>
      <div class="notice">Customer warning: Do not pay before owner confirmation.</div>
      <p><strong>After confirmation, pay on Google Pay:</strong> ${paymentNumber}</p>
    </div>
  `;
}

function makeMessages(customer) {
  const { lines, gstTotal, grandTotal } = getTotals();
  const items = lines.slice(0, 25).map((l) => `${l.code} ${l.name} x${l.qty} = ${inr(l.total)}`).join(" | ");
  const ownerMsg = `New order for NV Automobiles\nName: ${customer.name}\nPhone: ${customer.number}\nGSTIN: ${customer.gstin}\nAddress: ${customer.address}\nEmail: ${customer.email}\nTransport: ${customer.transport}\nItems: ${items}\nGST Total: ${inr(gstTotal)}\nGrand Total: ${inr(grandTotal)}\nPlease edit and confirm invoice.`;
  const customerMsg = `NV Automobiles order summary\nItems: ${items}\nInvoice Total: ${inr(grandTotal)}\nWARNING: Do not pay before confirmation.\nAfter confirmation pay on Google Pay: ${paymentNumber}`;
  return { ownerMsg, customerMsg };
}

orderForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const { lines } = getTotals();
  if (!lines.length) {
    alert("Please add at least one item to cart.");
    return;
  }

  const customer = {
    name: document.getElementById("customerName").value.trim(),
    number: document.getElementById("customerNumber").value.trim(),
    gstin: document.getElementById("customerGstin").value.trim(),
    address: document.getElementById("customerAddress").value.trim(),
    email: document.getElementById("customerEmail").value.trim(),
    transport: document.getElementById("transportMode").value.trim()
  };

  renderInvoice(customer);
  const { ownerMsg, customerMsg } = makeMessages(customer);
  const ownerWa = `https://wa.me/91${ownerNumber}?text=${encodeURIComponent(ownerMsg)}`;
  const customerWa = `https://wa.me/91${customer.number.replace(/\D/g, "")}?text=${encodeURIComponent(customerMsg)}`;
  const ownerMail = `mailto:${ownerEmails.join(",")}?subject=${encodeURIComponent("New GST Order - NV Automobiles")}&body=${encodeURIComponent(ownerMsg)}`;

  invoiceWrap.insertAdjacentHTML("beforeend", `
    <div class="invoice-box">
      <h4>Notification Actions</h4>
      <div class="row">
        <a href="${ownerWa}" target="_blank"><button type="button">WhatsApp Owner (9449830915)</button></a>
        <a href="${ownerMail}"><button type="button">Email Owner</button></a>
        <a href="${customerWa}" target="_blank"><button type="button">WhatsApp Customer</button></a>
      </div>
      <div class="notice">Customer gets warning not to pay before confirmation. Owner receives customer details automatically in the draft message.</div>
    </div>
  `);
});

searchBox.addEventListener("input", () => {
  const q = searchBox.value.toLowerCase().trim();
  filtered = allProducts.filter((p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q));
  visibleCount = 60;
  renderCatalog();
});

loadMoreBtn.addEventListener("click", () => {
  visibleCount += 60;
  renderCatalog();
});

window.addToCart = addToCart;
window.removeFromCart = removeFromCart;

renderCatalog();
renderInvoice();
