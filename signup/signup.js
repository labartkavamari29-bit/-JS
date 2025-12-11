const registerForm = document.getElementById("Form");

document.querySelector(".burger-menu").addEventListener("click", () => {
  document.querySelector(".navbar").classList.toggle("active");
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  const userData = Object.fromEntries(formData);

  try {
    const response = await fetch(
      "https://api.everrest.educata.dev/auth/sign_up",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userData),
      }
    );
    const result = await response.json();
    console.log(result);
  } catch (error) {
    console.log(`error: ${error}`);
  }
});
