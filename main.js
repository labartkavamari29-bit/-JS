const cardsContainer = document.getElementById("cards");
const category = document.getElementById("category");
const categorys = document.getElementById("categorys");
const brand = document.getElementById("Brand");
const rating = document.getElementById("rating");
const minPrice = document.getElementById("min-price");
const maxPrice = document.getElementById("max-price");
const applyBtn = document.getElementById("filteredButton");
const logo = document.querySelector(".logo");
const token = sessionStorage.getItem("token");
const signs = document.querySelector(".signs");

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

document.querySelector(".burger-menu").addEventListener("click", () => {
  document.querySelector(".navbar").classList.toggle("active");
});


async function getProducts() {
  try {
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

    const response = await fetch(
      "https://api.everrest.educata.dev/shop/products/all?page_index=1&page_size=50"
    );
    const result = await response.json();
    const products = result.products || [];

    cardsContainer.innerHTML = "";

    products.forEach((product) => {
      const card = document.createElement("div");
      card.classList.add("card");
      let cartItem = cart?.products?.find(
        (p) => p.product?._id === product._id
      );
      let quantityInCart = cartItem ? cartItem.quantity : 0;

      let controlsHTML = "";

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

      card.innerHTML = `
      

      <div class="imgdiv">
          <img class="images" 
               src="https://corsproxy.io/?${encodeURIComponent(
                 product.thumbnail
               )}" 
               alt="${product.title}" />
      </div>
      
        <div class="card-body">
          <h5 class="details card-title">${product.title}</h5>

          <p class="card-text">
            ${Math.round(product.price.current * 3.1)}₾
            <span>${Math.round(product.price.beforeDiscount * 3.1)}₾</span>
          </p>

          <p class="card-rating">⭐ ${product.rating.toFixed(1)}</p>
          <p class="quant"></p>
          ${controlsHTML}
        </div>
      `;
      let stockText = card.querySelector(".quant");
      if (product.stock >= 1) {
        stockText.textContent = "მარაგშია";
      } else if (product.stock <= 0) {
        stockText.textContent = "არ არის მარაგში";
      }
      card.querySelector(".details").addEventListener("click", () => {
        window.location.href = `./details/details.html?id=${product._id}`;
      });
      card.querySelector(".add-cart").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        addCart(product, button);
      });

      cardsContainer.appendChild(card);
    });
  } catch (error) {
    console.log("Error loading products:", error);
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
    console.log("Current cart:", cart);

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

    result = await response.json();
    console.log("Add/update cart result:", result);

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

        const decreaseBtn = quantityControls.querySelector(".decrease");
        const increaseBtn = quantityControls.querySelector(".increase");
        const quantityDisplay = quantityControls.querySelector(".quantity");
        let currentQuantity = newQuantity;

        decreaseBtn.addEventListener("click", async () => {
          if (currentQuantity > 1) {
            currentQuantity -= 1;
            const ok = await updateCartFromCard(data.id, currentQuantity);
            if (ok) {
              quantityDisplay.textContent = currentQuantity;
            }
          } else if (currentQuantity === 1) {
            const ok = await deleteFromCart(data.id);
            if (ok) {
              quantityControls.replaceWith(buttonElement);
              alert("პროდუქტი წაშლილი იქნა კალათიდან");
            }
          }
        });

        increaseBtn.addEventListener("click", async () => {
          currentQuantity += 1;
          const ok = await updateCartFromCard(data.id, currentQuantity);
          if (ok) {
            quantityDisplay.textContent = currentQuantity;
          }
        });

        buttonElement.replaceWith(quantityControls);
      }

      alert("პროდუქტი წარმატებით დაემატა კალათაში!");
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
    console.error("Error adding/updating cart:", error);
    alert("შეცდომა: " + error.message);
  }
}

getProducts();

categorys.addEventListener("change", async () => {
  try {
    let api =
      "https://api.everrest.educata.dev/shop/products/search?page_index=1&page_size=38";
    if (categorys.value) api += `&category_id=${categorys.value}`;
    const response = await fetch(api);
    const data = await response.json();
    renderProducts(data.products || []);
  } catch (error) {
    console.error("Category filter error:", error);
  }
});
logo.addEventListener("click", () => {
  categorys.innerHTML = `
     <option value="">ყველა</option>
     <option value="2">მობილური</option>
     <option value="1">ლეპტოპი</option>
  `;
  window.location.href = "./index.html";
});

applyBtn.addEventListener("click", async () => {
  try {
    let finalRating = 0;

    if (rating.value > 4 && rating.value <= 5) {
      finalRating = 5;
    } else if (rating.value > 3 && rating.value <= 4) {
      finalRating = 4;
    } else if (rating.value > 2 && rating.value <= 3) {
      finalRating = 3;
    }

    let api =
      "https://api.everrest.educata.dev/shop/products/search?page_index=1&page_size=38";
    if (category.value) api += `&category_id=${category.value}`;
    if (brand.value) api += `&brand=${brand.value}`;
    if (rating.value) api += `&rating=${finalRating}`;
    if (minPrice.value)
      api += `&price_min=${Math.round(minPrice.value / 3.1).toFixed(1)}`;
    if (maxPrice.value)
      api += `&price_max=${Math.round(maxPrice.value / 3.1).toFixed(1)}`;

    const response = await fetch(api);
    const data = await response.json();
    console.log("გაფილტრული პროდუქტები:", data);
    renderProducts(data.products || []);
  } catch (error) {
    console.log(`error:${error}`);
  }
});
logo.addEventListener("click", (e) => {
  window.location.href = "./index.html";
});

function renderProducts(products) {
  cardsContainer.innerHTML = "";
  if (!products.length) {
    cardsContainer.innerHTML = "<p>პროდუქტი ვერ მოიძებნა.</p>";
    return;
  }

  products.forEach((product) => {
    const card = document.createElement("div");
    card.classList.add("card");
    card.innerHTML = `
          <div class="imgdiv">
        <img class="images" src="https://corsproxy.io/?${encodeURIComponent(
          product.thumbnail
        )}" alt="${product.title}" />
      </div>

      <div class="card-body">
        <h5 class="details card-title">${product.title}</h5>

        <p class="card-text">
          ${Math.round(product.price.current * 3.1)}₾
          <span>${Math.round(product.price.beforeDiscount * 3.1)}₾</span>
        </p>

        <p class="card-rating">⭐ ${product.rating.toFixed(1)}</p>

        <button class="add-cart btn-cart">
          <i class="bi bi-cart"></i>
        </button>
      </div>
    `;
    card.querySelector(".details").addEventListener("click", () => {
      window.location.href = `./details/details.html?id=${product._id}`;
    });
    card.querySelector(".add-cart").addEventListener("click", () => {
      addCart(product);
    });

    cardsContainer.appendChild(card);
  });
}
