const signs = document.querySelector(".signs");
const token = sessionStorage.getItem("token");
const logo = document.querySelector(".logo");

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


const cardsContainer = document.getElementById("cards");

async function getCartData() {
  const token = sessionStorage.getItem("token");

  if (!token) {
    alert("გაიარეთ ავტორიზაცია რომ ნახოთ კალათა.");
    window.location.href = "../index.html";
    return;
  }

  try {
    const response = await fetch("https://api.everrest.educata.dev/shop/cart", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const cart = await response.json();
    console.log("CART:", cart);

    if (!cart.products || cart.products.length === 0) {
      cardsContainer.innerHTML = "<h2>კალათა ცარიელია</h2>";
      return;
    }

    cardsContainer.innerHTML = "";

    cart.products.forEach((item) => {
      const productId = item.productId;
      const currentPrice = item.pricePerQuantity;
      const beforeDiscount = item.beforeDiscountPrice;
      const quantitys = item.quantity;

      const card = document.createElement("div");
      card.classList.add("card");
      console.log(cart);

      card.innerHTML = `
        <h3 class="title"></h3>
        <div class="quantity-controls">
          <button class="decrease">-</button>
          <p class="quantity">${quantitys}</p>
          <button class="increase">+</button>
        </div>

        <div class="price">
          <p class="current">${Math.round(currentPrice * 3.1 * quantitys)}₾</p>
          <p class="before">${Math.round(beforeDiscount * 3.1 * quantitys)}₾</p>
        </div>
        <div class="delete">
          <button class="delete"><i class="bi bi-trash3"></i></button>
        </div>
      `;

      const quantity = card.querySelector(".quantity");
      const decreaseBtn = card.querySelector(".decrease");
      const increaseBtn = card.querySelector(".increase");
      const deleteBtn = card.querySelector(".delete");
      const priceElements = card.querySelectorAll(".price p");

      (async () => {
        try {
          const productRes = await fetch(
            `https://api.everrest.educata.dev/shop/products/id/${productId}`
          );
          if (productRes.ok) {
            const product = await productRes.json();
            const titleElement = card.querySelector("h3");
            if (titleElement) {
              titleElement.textContent = product.title || "პროდუქტი";
            }
          }
        } catch (err) {
          console.error("Failed to fetch product details:", err);
        }
      })();

      decreaseBtn.addEventListener("click", async () => {
        if (item.quantity > 1) {
          const newQty = item.quantity - 1;
          const ok = await updateCart(productId, newQty);

          if (ok) {
            item.quantity = newQty;
            quantity.textContent = newQty;
            priceElements[0].textContent =
              Math.round(item.pricePerQuantity * newQty * 3.1) + "₾";
            priceElements[1].textContent =
              Math.round(item.beforeDiscountPrice * newQty * 3.1) + "₾";
          } else {
            alert("ვერ მოხერხდა რაოდენობის შემცირება");
          }
        }
      });

      increaseBtn.addEventListener("click", async () => {
        const newQty = item.quantity + 1;
        console.log("Before update - item.quantity:", item.quantity);
        console.log("newQty:", newQty);
        console.log("priceElements:", priceElements);
        const ok = await updateCart(productId, newQty);

        if (ok) {
          item.quantity = newQty;
          quantity.textContent = newQty;
          console.log(
            "Price calculation:",
            Math.round(item.pricePerQuantity * newQty * 3.1)
          );
          priceElements[0].textContent =
            Math.round(item.pricePerQuantity * newQty * 3.1) + "₾";
          priceElements[1].textContent =
            Math.round(item.beforeDiscountPrice * newQty * 3.1) + "₾";
        } else {
          alert("ვერ მოხერხდა რაოდენობის გაზრდა");
        }
      });

      deleteBtn.addEventListener("click", async () => {
        const ok = await deleteCartItem(productId);

        if (ok) {
          card.remove();
          alert("პროდუქტი წაშლილი იქნა კალატიდან");
        } else {
          alert("ვერ მოხერხდა პროდუქტის წაშლა");
        }
      });

      cardsContainer.appendChild(card);
    });

    displayTotalPrice(cart);
    updateTotalPriceWithoutRefresh();
  } catch (err) {
    console.error("Cart GET failed:", err);
    console.error("Error details:", err.message);
    cardsContainer.innerHTML = "<h2>კალათის ჩატვირთვა ვერ მოხერხდა</h2>";
  }
}

async function updateCart(productId, quantity) {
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

    if (!res.ok) {
      const error = await res.json();
      console.error("PATCH error:", error);
      return false;
    }

    console.log("Product updated successfully");
    return true;
  } catch (err) {
    console.error("PATCH failed:", err);
    return false;
  }
}

async function deleteCartItem(productId) {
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

    if (!res.ok) {
      const error = await res.json();
      console.error("DELETE error:", error);
      return false;
    }

    console.log("Product deleted successfully");
    return true;
  } catch (err) {
    console.error("DELETE failed:", err);
    return false;
  }
}

function updateTotalPriceWithoutRefresh() {
  const decreaseButtons = document.querySelectorAll(".decrease");
  const increaseButtons = document.querySelectorAll(".increase");
  const deleteButtons = document.querySelectorAll(".delete");

  decreaseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTimeout(() => {
        const token = sessionStorage.getItem("token");
        fetch("https://api.everrest.educata.dev/shop/cart", {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((cart) => displayTotalPrice(cart));
      }, 300);
    });
  });

  increaseButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTimeout(() => {
        const token = sessionStorage.getItem("token");
        fetch("https://api.everrest.educata.dev/shop/cart", {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((cart) => displayTotalPrice(cart));
      }, 300);
    });
  });

  deleteButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setTimeout(() => {
        const token = sessionStorage.getItem("token");
        fetch("https://api.everrest.educata.dev/shop/cart", {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => res.json())
          .then((cart) => displayTotalPrice(cart));
      }, 300);
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  getCartData();
});

logo.addEventListener("click", () => {
  window.location.href = "./index.html";
});

function displayTotalPrice(cart) {
  const totalCurrentPrice = cart.total.price.current * 3.1;

  const totalPriceEl = document.querySelector(".total-price-current");

  if (totalPriceEl) {
    totalPriceEl.textContent = Math.round(totalCurrentPrice) + "₾";
  }
}
