(() => {
  const products = window.WATER_PRODUCTS || [];
  const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 0 });
  const cartKey = "pageOneWaterCart_v1";
  const productGrid = document.getElementById("productGrid");
  const searchInput = document.getElementById("productSearch");
  const categoryButtons = [...document.querySelectorAll(".filter-chip")];
  const priceFilter = document.getElementById("priceFilter");
  const sortSelect = document.getElementById("sortProducts");
  const emptyState = document.getElementById("emptyState");
  const cartDrawer = document.getElementById("cartDrawer");
  const overlay = document.getElementById("overlay");
  const modal = document.getElementById("productModal");
  let selectedCategory = "All";
  let modalProduct = null;
  let modalQuantity = 1;
  let cart = readCart();

  function readCart() {
    try {
      const saved = window.localStorage.getItem(cartKey);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new TypeError("Saved cart data must be an array.");
      return parsed.filter((line) => {
        const valid = products.some((product) => product.id === line.id) &&
          Number.isInteger(line.quantity) && line.quantity > 0;
        if (!valid) console.error("Ignoring an invalid item in the saved cart.", line);
        return valid;
      });
    } catch (error) {
      console.error("Could not read the saved cart.", error);
      return [];
    }
  }

  function saveCart() {
    try {
      window.localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save the cart to local storage.", error);
      showToast("Your cart changed, but couldn't be saved on this device.", "bi-exclamation-circle");
    }
  }

  function formatPrice(value) {
    return currency.format(value);
  }

  function getProduct(id) {
    return products.find((product) => product.id === id);
  }

  function getSubtotal() {
    return cart.reduce((total, line) => {
      const product = getProduct(line.id);
      return total + (product ? product.price * line.quantity : 0);
    }, 0);
  }

  function renderProducts() {
    const query = searchInput.value.trim().toLowerCase();
    const maxPrice = priceFilter.value === "all" ? Infinity : Number(priceFilter.value);
    let visible = products.filter((product) => {
      const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
      const matchesPrice = product.price <= maxPrice;
      const matchesSearch = `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query);
      return matchesCategory && matchesPrice && matchesSearch;
    });

    if (sortSelect.value === "price-low") visible.sort((a, b) => a.price - b.price);
    if (sortSelect.value === "price-high") visible.sort((a, b) => b.price - a.price);
    if (sortSelect.value === "rating") visible.sort((a, b) => b.rating - a.rating);

    productGrid.innerHTML = visible.map((product) => `
      <article class="product-card">
        <div class="product-image-wrap">
          <img src="${product.image}" alt="${product.name}" loading="lazy">
          ${product.badge ? `<span class="product-badge ${product.compareAt ? "sale" : ""}">${product.badge}</span>` : ""}
          <button class="quick-view" type="button" data-details="${product.id}"><i class="bi bi-eye"></i> Quick view</button>
        </div>
        <div class="product-card-body">
          <span class="product-category">${product.category}</span>
          <button class="product-name text-start border-0 bg-transparent p-0 w-100" type="button" data-details="${product.id}">${product.name}</button>
          <p class="product-description">${product.description}</p>
          <div class="rating-row"><span class="rating-stars" aria-label="${product.rating} out of 5 stars">★★★★★</span><span class="rating-value">${product.rating} (${product.reviews})</span></div>
          <div class="product-price-row"><strong class="product-price">${formatPrice(product.price)}</strong>${product.compareAt ? `<span class="product-compare">${formatPrice(product.compareAt)}</span>` : ""}</div>
          <span class="stock-status">Confirm availability</span>
          <div class="product-actions">
            <button class="add-cart-button" type="button" data-add="${product.id}"><i class="bi bi-bag-plus"></i> Add to cart</button>
            <button class="details-button" type="button" data-details="${product.id}" aria-label="View ${product.name} details"><i class="bi bi-arrow-up-right"></i></button>
          </div>
        </div>
      </article>
    `).join("");
    emptyState.classList.toggle("d-none", visible.length > 0);
    productGrid.classList.toggle("d-none", visible.length === 0);
    document.getElementById("productTotal").textContent = String(products.length);
  }

  function setCategory(category) {
    selectedCategory = category;
    categoryButtons.forEach((button) => {
      const active = button.dataset.category === category;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    renderProducts();
  }

  function showToast(message, icon = "bi-check-circle") {
    const region = document.getElementById("toastRegion");
    const toast = document.createElement("div");
    toast.className = "toast-message";
    toast.innerHTML = `<i class="bi ${icon}" aria-hidden="true"></i><span>${message}</span>`;
    region.append(toast);
    window.setTimeout(() => {
      toast.classList.add("leaving");
      window.setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  function addToCart(id, quantity = 1) {
    const product = getProduct(id);
    if (!product) {
      console.error("Cannot add a product that does not exist.", id);
      return;
    }
    const line = cart.find((item) => item.id === id);
    if (line) line.quantity += quantity;
    else cart.push({ id, quantity });
    saveCart();
    renderCart();
    showToast(`${product.name} added to your bag.`);
  }

  function renderCart() {
    const count = cart.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = getSubtotal();
    document.querySelectorAll(".cart-count").forEach((node) => { node.textContent = String(count); });
    document.querySelector(".drawer-count").textContent = `(${count})`;
    document.getElementById("cartSubtotal").textContent = formatPrice(subtotal);
    document.getElementById("cartShipping").textContent = "Confirm with Page One";
    document.getElementById("cartTotal").textContent = formatPrice(subtotal);

    const empty = cart.length === 0;
    document.getElementById("cartEmpty").classList.toggle("d-none", !empty);
    document.getElementById("drawerFooter").classList.toggle("d-none", empty);
    document.getElementById("cartItems").classList.toggle("d-none", empty);
    document.getElementById("cartItems").innerHTML = cart.map((line) => {
      const product = getProduct(line.id);
      if (!product) return "";
      return `
        <div class="cart-line">
          <img src="${product.image}" alt="">
          <div class="cart-line-info">
            <strong>${product.name}</strong><small>${formatPrice(product.price)} each</small>
            <div class="quantity-control" aria-label="Quantity for ${product.name}">
              <button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Decrease quantity">−</button>
              <span>${line.quantity}</span>
              <button type="button" data-quantity="${product.id}" data-change="1" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="cart-line-end"><strong>${formatPrice(product.price * line.quantity)}</strong><button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${product.name}"><i class="bi bi-trash3"></i></button></div>
        </div>
      `;
    }).join("");
  }

  function openCart() {
    closeProductModal();
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    overlay.classList.add("show");
    document.body.classList.add("no-scroll");
    document.querySelector(".close-drawer").focus();
  }

  function closeCart() {
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    overlay.classList.remove("show");
    if (!modal.classList.contains("open")) document.body.classList.remove("no-scroll");
  }

  function openProductModal(id) {
    const product = getProduct(id);
    if (!product) {
      console.error("Cannot show details for a product that does not exist.", id);
      return;
    }
    closeCart();
    modalProduct = product;
    modalQuantity = 1;
    const extraProducts = products.filter((item) => item.id !== product.id).slice(0, 2);
    const images = [product, ...extraProducts];
    document.getElementById("modalContent").innerHTML = `
      <div class="modal-product-layout">
        <div>
          <div class="modal-product-image"><img id="modalMainImage" src="${product.image}" alt="${product.name}"></div>
          <div class="modal-thumbnails">${images.map((item, index) => `<button class="${index === 0 ? "active" : ""}" type="button" data-image="${item.image}" data-alt="${item.name}" aria-label="View image ${index + 1}"><img src="${item.image}" alt=""></button>`).join("")}</div>
        </div>
        <div class="modal-product-info">
          <span class="eyebrow">${product.category.toUpperCase()}</span>
          <h2 id="modalProductName">${product.name}</h2>
          <div class="rating-row"><span class="rating-stars">★★★★★</span><span class="rating-value">${product.rating} · ${product.reviews} reviews</span></div>
          <div class="product-price-row"><strong class="product-price">${formatPrice(product.price)}</strong>${product.compareAt ? `<span class="product-compare">${formatPrice(product.compareAt)}</span>` : ""}</div>
          <p>${product.description} Designed to make everyday water care feel refreshingly straightforward.</p>
          <div class="modal-specs">${product.specs.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("")}</div>
          <div class="modal-stock"><i class="bi bi-info-circle"></i> Sample listing — confirm availability with Page One</div>
          <div class="modal-buy-row">
            <div class="modal-quantity"><button type="button" data-modal-quantity="-1" aria-label="Decrease quantity">−</button><span id="modalQuantity">1</span><button type="button" data-modal-quantity="1" aria-label="Increase quantity">+</button></div>
            <button class="button button-blue" type="button" data-modal-add="${product.id}"><i class="bi bi-bag-plus"></i> Add to bag</button>
          </div>
        </div>
      </div>
    `;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    overlay.classList.add("show");
    document.body.classList.add("no-scroll");
    modal.querySelector(".modal-close").focus();
  }

  function closeProductModal() {
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!cartDrawer.classList.contains("open")) {
      overlay.classList.remove("show");
      document.body.classList.remove("no-scroll");
    }
  }

  categoryButtons.forEach((button) => button.addEventListener("click", () => setCategory(button.dataset.category)));
  document.querySelectorAll("[data-category-link]").forEach((link) => {
    link.addEventListener("click", () => setCategory(link.dataset.categoryLink));
  });
  searchInput.addEventListener("input", renderProducts);
  priceFilter.addEventListener("change", renderProducts);
  sortSelect.addEventListener("change", renderProducts);
  document.getElementById("resetFilters").addEventListener("click", () => {
    searchInput.value = "";
    priceFilter.value = "all";
    sortSelect.value = "featured";
    setCategory("All");
  });
  document.querySelector(".search-toggle").addEventListener("click", () => {
    document.getElementById("products").scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => searchInput.focus(), 350);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      event.preventDefault();
      searchInput.focus();
    }
    if (event.key === "Escape") {
      closeCart();
      closeProductModal();
      navPanel.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
  });
  productGrid.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add]");
    const detailsButton = event.target.closest("[data-details]");
    if (addButton) addToCart(addButton.dataset.add);
    if (detailsButton) openProductModal(detailsButton.dataset.details);
  });
  document.getElementById("cartItems").addEventListener("click", (event) => {
    const quantityButton = event.target.closest("[data-quantity]");
    const removeButton = event.target.closest("[data-remove]");
    if (quantityButton) {
      const line = cart.find((item) => item.id === quantityButton.dataset.quantity);
      if (!line) return;
      line.quantity += Number(quantityButton.dataset.change);
      if (line.quantity < 1) cart = cart.filter((item) => item.id !== line.id);
      saveCart();
      renderCart();
    }
    if (removeButton) {
      cart = cart.filter((item) => item.id !== removeButton.dataset.remove);
      saveCart();
      renderCart();
      showToast("Item removed from your bag.");
    }
  });
  document.querySelectorAll(".cart-trigger").forEach((button) => button.addEventListener("click", openCart));
  document.querySelector(".close-drawer").addEventListener("click", closeCart);
  overlay.addEventListener("click", () => {
    closeCart();
    closeProductModal();
  });
  document.getElementById("cartEmpty").querySelector("button").addEventListener("click", closeCart);
  document.querySelectorAll(".continue-shopping").forEach((button) => button.addEventListener("click", closeCart));
  document.querySelector(".checkout-button").addEventListener("click", () => {
    showToast("Checkout isn't connected in this demo. Message Page One to confirm an order.", "bi-info-circle");
  });
  modal.addEventListener("click", (event) => {
    if (event.target.closest(".modal-close")) closeProductModal();
    const quantityButton = event.target.closest("[data-modal-quantity]");
    const addButton = event.target.closest("[data-modal-add]");
    const thumbnail = event.target.closest("[data-image]");
    if (quantityButton) {
      modalQuantity = Math.max(1, modalQuantity + Number(quantityButton.dataset.modalQuantity));
      document.getElementById("modalQuantity").textContent = String(modalQuantity);
    }
    if (addButton) addToCart(addButton.dataset.modalAdd, modalQuantity);
    if (thumbnail) {
      modal.querySelectorAll(".modal-thumbnails button").forEach((button) => button.classList.toggle("active", button === thumbnail));
      const mainImage = document.getElementById("modalMainImage");
      mainImage.src = thumbnail.dataset.image;
      mainImage.alt = thumbnail.dataset.alt;
    }
  });
  document.querySelectorAll(".navbar .nav-links a").forEach((link) => link.addEventListener("click", () => {
    navPanel.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
  }));
  const navToggle = document.querySelector(".navbar-toggler");
  const navPanel = document.getElementById("primaryNav");
  navToggle.addEventListener("click", () => {
    const expanded = navToggle.getAttribute("aria-expanded") === "true";
    navToggle.setAttribute("aria-expanded", String(!expanded));
    navPanel.classList.toggle("open", !expanded);
  });
  document.getElementById("contactForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    showToast("This form is a demo. Please message Page One on Facebook to reach the team.", "bi-info-circle");
  });
  document.getElementById("newsletterForm").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    showToast("Newsletter signup isn't connected in this demo.", "bi-info-circle");
  });
  document.getElementById("currentYear").textContent = String(new Date().getFullYear());

  renderProducts();
  renderCart();
})();
