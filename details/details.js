const cardContainer = document.getElementById("card-container");
const logo = document.querySelector(".logo");

document.querySelector(".burger-menu").addEventListener("click", () => {
  document.querySelector(".navbar").classList.toggle("active");
});

async function getProductById() {
  const token = sessionStorage.getItem("token");

  let cart = null;
  if (token) {
    const cartResponse = await fetch(
      "https://api.everrest.educata.dev/shop/cart",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (cartResponse.ok) {
      cart = await cartResponse.json();
    }
  }

  const productId = new URLSearchParams(window.location.search).get("id");
  const response = await fetch(
    `https://api.everrest.educata.dev/shop/products/id/${productId}`
  );
  const product = await response.json();
  const card = document.createElement("div");
  card.classList.add("card");
  card.dataset.productId = product._id;

  const allImages = [product.thumbnail, ...(product.images || [])].filter(
    Boolean
  );

  let cartItem = cart?.products?.find((p) => p.productId === product._id);
  let quantityInCart = cartItem ? cartItem.quantity : 0;

  if (quantityInCart > 0) {
    controlsHTML = `
    <div class="quantity-controls">
      <button class="decrease">-</button>
      <p class="quantity">${quantityInCart}</p>
      <button class="increase">+</button>
    </div>
  `;
  } else {
    controlsHTML = `
    <button class="add-cart">
      <i class="bi bi-cart"></i>
    </button>
  `;
  }

  const imagesHtml = allImages
    .map(
      (img) => `
      <div class="carousel-item">
        <img src="https://corsproxy.io/?${encodeURIComponent(img)}" alt="${
        product.name
      }" />
      </div>
    `
    )
    .join("");

  card.innerHTML = `
    <div class="carousel">
      ${imagesHtml}
      <div class="carousel-nav"></div>
    </div>

<div class="card-body">
  <h5 id="details" class="card-title">${product.title}</h5>
  <div class="card-inner">
    <div class="card-inner-top">
      <p class="inner-text">კატეგორია: <span>${product.category.name}</span></p>
      <p class="inner-text">ხელმისაწვდომია: <span>${product.stock}</span></p>
      <p class="inner-text">ბრენდი: <span>${product.brand}</span></p>
      <p class="inner-text">რეიტინგი: <span>⭐ ${product.rating.toFixed(
        1
      )}</span></p>
    </div>
    <div class="card-inner-bottom">
      <div class="card-inner-bottom-top">
        <p class="card-text">
          <span class="current-price">${Math.round(
            product.price.current * 3.1
          )}₾</span>
          <span class="before-price">${Math.round(
            product.price.beforeDiscount * 3.1
          )}₾</span>
        </p>
        ${controlsHTML}
      </div>
      <div class="card-inner-bottom-bottom">
        <button class="reviewbtn">შეფასება</button>
        <button class="back"><a href="../index.html">უკან</a></button>
      </div>
    </div>
  </div>
</div>`;

  card.querySelector(".reviewbtn").addEventListener("click", () => {
    ratingModal.style.display = "flex";
  });

  const addCartBtn = card.querySelector(".add-cart");
  if (addCartBtn) {
    addCartBtn.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      addCart(product, button);
    });
  } else {
    // quantity-controls რომ აჩვენო
    const quantityControls = card.querySelector(".quantity-controls");
    if (quantityControls) {
      setupQuantityControls(quantityControls, product, quantityInCart);
    }
  }

  cardContainer.appendChild(card);

  // Carousel functionality
  document.querySelectorAll(".carousel").forEach((carousel) => {
    const items = carousel.querySelectorAll(".carousel-item");
    const nav = carousel.querySelector(".carousel-nav");
    nav.innerHTML = Array.from(
      items,
      () => `<button class="carousel-btn"></button>`
    ).join("");

    const buttons = nav.querySelectorAll(".carousel-btn");

    buttons.forEach((button, index) => {
      button.addEventListener("click", () => {
        items.forEach((item) => item.classList.remove("selected"));
        buttons.forEach((btn) => btn.classList.remove("selected"));

        items[index].classList.add("selected");
        button.classList.add("selected");
      });
    });

    if (items.length > 0) {
      items[0].classList.add("selected");
      buttons[0].classList.add("selected");
    }
  });
}

function setupQuantityControls(quantityControls, product, initialQuantity) {
  const decreaseBtn = quantityControls.querySelector(".decrease");
  const increaseBtn = quantityControls.querySelector(".increase");
  const quantityDisplay = quantityControls.querySelector(".quantity");
  const card = quantityControls.closest(".card");
  const currentPrice = card.querySelector(".current-price");
  const beforePrice = card.querySelector(".before-price");
  let currentQuantity = initialQuantity;

  decreaseBtn.addEventListener("click", async () => {
    if (currentQuantity > 1) {
      currentQuantity -= 1;
      const ok = await updateCartFromCard(product._id, currentQuantity);
      if (ok) {
        quantityDisplay.textContent = currentQuantity;
        updatePrices(currentPrice, beforePrice, product, currentQuantity);
      }
    } else if (currentQuantity === 1) {
      const ok = await deleteFromCart(product._id);
      if (ok) {
        location.reload();
      }
    }
  });

  increaseBtn.addEventListener("click", async () => {
    currentQuantity += 1;
    const ok = await updateCartFromCard(product._id, currentQuantity);
    if (ok) {
      quantityDisplay.textContent = currentQuantity;
      updatePrices(currentPrice, beforePrice, product, currentQuantity);
    }
  });
}

function updatePrices(currentPriceEl, beforePriceEl, product, quantity) {
  if (currentPriceEl) {
    currentPriceEl.textContent =
      Math.round(product.price.current * quantity * 3.1) + "₾";
  }
  if (beforePriceEl) {
    beforePriceEl.textContent =
      Math.round(product.price.beforeDiscount * quantity * 3.1) + "₾";
  }
}

async function addCart(productData, buttonElement) {
  const token = sessionStorage.getItem("token");

  if (!token) {
    alert("გაიარეთ ავტორიზაცია რომ შეძლოთ პროდუქტის კალათაში დამატება.");
    return;
  }

  const data = {
    id: productData._id || productData.productId,
    quantity: 1,
  };

  try {
    const getResponse = await fetch(
      "https://api.everrest.educata.dev/shop/cart",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!getResponse.ok) {
      throw new Error("კალათის წამოღება ვერ მოხერხდა");
    }

    const cart = await getResponse.json();

    let existingProduct = null;
    if (
      cart.products &&
      Array.isArray(cart.products) &&
      cart.products.length > 0
    ) {
      existingProduct = cart.products.find(
        (item) => item.productId === data.id
      );
    }

    const newQuantity = existingProduct ? existingProduct.quantity + 1 : 1;

    const response = await fetch(
      "https://api.everrest.educata.dev/shop/cart/product",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: data.id,
          quantity: newQuantity,
        }),
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Failed to add/update product in cart:", result);
      alert(result.message || "ვერ შესრულდა პროდუქტების კალათაში დამატება!");
    } else {
      if (buttonElement) {
        const quantityControls = document.createElement("div");
        quantityControls.className = "quantity-controls";
        quantityControls.innerHTML = `
          <button class="decrease">-</button>
          <p class="quantity">${newQuantity}</p>
          <button class="increase">+</button>
        `;

        buttonElement.replaceWith(quantityControls);
        setupQuantityControls(quantityControls, productData, newQuantity);
      }

      alert("პროდუქტი წარმატებით დაემატა კალათაში!");

      // cart.html-ზე გადახვევა
      setTimeout(() => {
        window.location.href = "../cart/cart.html";
      }, 500);
    }
  } catch (error) {
    console.error("Error adding/updating cart:", error);
    alert("შეცდომა: " + error.message);
  }
}

async function updateCartFromCard(productId, quantity) {
  const token = sessionStorage.getItem("token");

  try {
    const res = await fetch(
      "https://api.everrest.educata.dev/shop/cart/product",
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: productId,
          quantity: quantity,
        }),
      }
    );

    return res.ok;
  } catch (error) {
    console.error("Error updating cart:", error);
    return false;
  }
}

async function deleteFromCart(productId) {
  const token = sessionStorage.getItem("token");

  try {
    const res = await fetch(
      "https://api.everrest.educata.dev/shop/cart/product",
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: productId,
        }),
      }
    );

    return res.ok;
  } catch (error) {
    console.error("Error deleting from cart:", error);
    return false;
  }
}

getProductById();

function getStars(rating) {
  const maxStars = 5;
  let stars = "";

  for (let i = 1; i <= maxStars; i++) {
    if (i <= rating) {
      stars += "★";
    } else {
      stars += "☆";
    }
  }
  return stars;
}

const ratingModal = document.getElementById("ratingModal");
const modalStarsContainer = document.getElementById("modalStars");
const modalOkBtn = document.getElementById("modalOkBtn");
const modalCloseBtn = document.querySelector(".close");

let selectedRating = 0;

// Modal close
modalCloseBtn.addEventListener("click", () => {
  ratingModal.style.display = "none";
});

// Close outside
window.addEventListener("click", (e) => {
  if (e.target === ratingModal) ratingModal.style.display = "none";
});

// Create stars clickable
modalStarsContainer.innerHTML = "";
for (let i = 1; i <= 5; i++) {
  const star = document.createElement("span");
  star.textContent = "☆";

  star.addEventListener("click", () => {
    selectedRating = i;
    updateModalStars();
  });

  modalStarsContainer.appendChild(star);
}

function updateModalStars() {
  const allStars = modalStarsContainer.querySelectorAll("span");
  allStars.forEach((star, idx) => {
    star.textContent = idx < selectedRating ? "★" : "☆";
  });
}

modalOkBtn.addEventListener("click", async () => {
  if (!selectedRating) {
    alert("გთხოვ შეაფასო პროდუქტი");
    return;
  }

  const productId = new URLSearchParams(window.location.search).get("id");

  const data = {
    productId: productId,
    rate: selectedRating,
  };

  try {
    const token = sessionStorage.getItem("token");
    const response = await fetch(
      "https://api.everrest.educata.dev/shop/products/rate",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      }
    );

    const resJson = await response.json();
    console.log("rate response:", resJson);

    if (!response.ok) {
      alert("Error: " + (resJson.message || JSON.stringify(resJson)));
      return;
    }

    alert("მადლობა შეფასებისთვის!");
    ratingModal.style.display = "none";
  } catch (error) {
    console.log("Fetch error:", error);
    alert("სერვერთან კავშირის პრობლემა!");
  }
});

const signs = document.querySelector(".signs");
const token = sessionStorage.getItem("token");

if (token) {
  signs.innerHTML = `      
  <button id="logoutBtn">
    <i class="bi bi-box-arrow-right"></i> გამოსვლა
  </button>`;
} else {
  signs.innerHTML = `
 <div class="sign-btn">
    <i class="bi bi-person-circle"></i>
    <a href="./signin/signin.html" class="nav-item">შესვლა</a>
    <a href="./signup/signup.html" class="nav-item"> რეგისტრაცია</a>
 </div>
  `;
}
logo.addEventListener("click", () => {
  window.location.href = "./index.html";
});
