(() => {
  const products = window.WATER_PRODUCTS || [];
  const cartKey = "pageOneWaterCart_v1";
  const productGrid = document.getElementById("productGrid");
  const searchInput = document.getElementById("productSearch");
  const categoryButtons = [...document.querySelectorAll(".filter-chip")];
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
        const product = products.find((item) => item.id === line.id);
        const valid = product &&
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

  function getProduct(id) {
    return products.find((product) => product.id === id);
  }

  function getMessengerLink(message) {
    return `https://m.me/watersupplierinPalawan?text=${encodeURIComponent(message)}`;
  }

  function getQuoteMessageLines(productToInclude) {
    const items = cart.map((line) => {
      const product = getProduct(line.id);
      return product ? `- ${product.name} (Qty: ${line.quantity})` : null;
    }).filter(Boolean);

    if (productToInclude && !cart.some((line) => line.id === productToInclude.id)) {
      items.push(`- ${productToInclude.name} (Qty: 1)`);
    }

    return items;
  }

  function createQuoteMessage(items) {
    return [
      "Hi Page One, I'd like a quote for these items:",
      ...items,
      "",
      "Please confirm pricing, availability, delivery, and installation. Thank you!"
    ].join("\n");
  }

  function getQuoteLink(product) {
    return getMessengerLink(createQuoteMessage(getQuoteMessageLines(product)));
  }

  function getMessengerCheckoutUrl() {
    return getMessengerLink(createQuoteMessage(getQuoteMessageLines()));
  }

  function updateQuoteLinks() {
    document.querySelectorAll("[data-quote]").forEach((link) => {
      const product = getProduct(link.dataset.quote);
      if (product) link.href = getQuoteLink(product);
    });
  }

  function renderProducts() {
    const query = searchInput.value.trim().toLowerCase();
    let visible = products.filter((product) => {
      const matchesCategory = selectedCategory === "All" || product.category === selectedCategory;
      const matchesSearch = `${product.name} ${product.category} ${product.description}`.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });

    productGrid.innerHTML = visible.map((product) => `
      <article class="product-card" data-product-card="${product.id}">
        <button class="product-image-wrap product-image-button" type="button" data-details="${product.id}" aria-label="View details for ${product.name}">
          <img src="${product.image}" alt="" loading="lazy">
          ${product.badge ? `<span class="product-badge ${product.compareAt ? "sale" : ""}">${product.badge}</span>` : ""}
        </button>
        <div class="product-card-body">
          <span class="product-category">${product.category}</span>
          <button class="product-name text-start border-0 bg-transparent p-0 w-100" type="button" data-details="${product.id}">${product.name}</button>
          <p class="product-description">${product.description}</p>
          <div class="product-price-row"><strong class="product-price">Request a quote</strong></div>
          <span class="stock-status">Confirm availability</span>
          <div class="product-actions">
            <a class="quote-button" data-quote="${product.id}" href="${getQuoteLink(product)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-messenger"></i> Request a quote</a>
            <button class="add-cart-button" type="button" data-add="${product.id}"><i class="bi bi-bag-plus"></i> Add to cart</button>
            <button class="details-button" type="button" data-details="${product.id}" aria-label="View ${product.name} details"><i class="bi bi-arrow-up-right"></i></button>
          </div>
        </div>
      </article>
    `).join("");
    updateQuoteLinks();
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
      console.error("Cannot add a product that does not exist to the cart.", id);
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
    document.querySelectorAll(".cart-count").forEach((node) => { node.textContent = String(count); });
    document.querySelector(".drawer-count").textContent = `(${count})`;
    const checkoutLink = document.getElementById("checkoutButton");
    if (cart.length > 0) checkoutLink.href = getMessengerCheckoutUrl();
    else checkoutLink.removeAttribute("href");
    updateQuoteLinks();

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
            <strong>${product.name}</strong><small>Request a quote · Qty: ${line.quantity}</small>
            <div class="quantity-control" aria-label="Quantity for ${product.name}">
              <button type="button" data-quantity="${product.id}" data-change="-1" aria-label="Decrease quantity">−</button>
              <span>${line.quantity}</span>
              <button type="button" data-quantity="${product.id}" data-change="1" aria-label="Increase quantity">+</button>
            </div>
          </div>
          <div class="cart-line-end"><button class="remove-item" type="button" data-remove="${product.id}" aria-label="Remove ${product.name}"><i class="bi bi-trash3"></i></button></div>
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
    document.getElementById("modalContent").innerHTML = `
      <div class="modal-product-layout">
        <div>
          <div class="modal-product-image"><img id="modalMainImage" src="${product.image}" alt="${product.name}"></div>
        </div>
        <div class="modal-product-info">
          <span class="eyebrow">${product.category.toUpperCase()}</span>
          <h2 id="modalProductName">${product.name}</h2>
          <div class="product-price-row"><strong class="product-price">Request a quote</strong></div>
          <p>${product.description}</p>
          <div class="modal-specs">${product.specs.map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join("")}</div>
          <div class="modal-stock"><i class="bi bi-info-circle"></i> Confirm current price, package inclusions, and availability with Page One.</div>
          <div class="modal-buy-row">
            <a class="button button-light modal-quote-button" data-quote="${product.id}" href="${getQuoteLink(product)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-messenger"></i> Request a quote</a>
            <div class="modal-quantity"><button type="button" data-modal-quantity="-1" aria-label="Decrease quantity">−</button><span id="modalQuantity">1</span><button type="button" data-modal-quantity="1" aria-label="Increase quantity">+</button></div>
            <button class="button button-blue" type="button" data-modal-add="${product.id}"><i class="bi bi-bag-plus"></i> Add to cart</button>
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
  document.getElementById("resetFilters").addEventListener("click", () => {
    searchInput.value = "";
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
    if (addButton) {
      addToCart(addButton.dataset.add);
      return;
    }
    if (detailsButton) {
      openProductModal(detailsButton.dataset.details);
      return;
    }
    if (event.target.closest("a, button")) return;
    const productCard = event.target.closest("[data-product-card]");
    if (productCard) openProductModal(productCard.dataset.productCard);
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
  modal.addEventListener("click", (event) => {
    if (event.target.closest(".modal-close")) closeProductModal();
    const quantityButton = event.target.closest("[data-modal-quantity]");
    const addButton = event.target.closest("[data-modal-add]");
    if (quantityButton) {
      modalQuantity = Math.max(1, modalQuantity + Number(quantityButton.dataset.modalQuantity));
      document.getElementById("modalQuantity").textContent = String(modalQuantity);
    }
    if (addButton) addToCart(addButton.dataset.modalAdd, modalQuantity);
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
