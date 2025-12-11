const logoutBtn = document.getElementById("logoutBtn");

async function signOut() {
  const token = sessionStorage.getItem("token");

  if (!token) {
    alert("არ ხართ ავტორიზებული!");
    return;
  }

  try {
    const response = await fetch(
      "https://api.everrest.educata.dev/auth/sign_out",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    if (response.ok) {
      sessionStorage.removeItem("token");
      alert("წარმატებით გაიარეთ Sign Out!");
      window.location.href = "./index.html";
    } else {
      const result = await response.json();
      alert(result.message || "Sign Out ვერ შესრულდა");
    }
  } catch (error) {
    console.error("Sign out error:", error);
    alert("სერვერთან კავშირის პრობლემა!");
  }
}

if (logoutBtn)
  logoutBtn.addEventListener("click", signOut, () => {
    window.location.href = "./index.html";
  });
