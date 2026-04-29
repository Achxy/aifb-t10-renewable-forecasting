const data = window.THEME_DATA;

const nav = document.getElementById("screen-nav");
const detail = document.getElementById("screen-detail");
const constraints = document.getElementById("constraint-list");

data.constraints.forEach((item) => {
  const li = document.createElement("li");
  li.textContent = item;
  constraints.appendChild(li);
});

function renderScreen(index) {
  detail.innerHTML = "";
  const card = document.createElement("article");
  card.className = "screen-card";
  card.innerHTML = `
    <p class="eyebrow">T10 / Screen ${index + 1}</p>
    <h2>${data.requiredScreens[index]}</h2>
    <p>This bootstrap mock holds the slot for the final operator story. Replace the placeholder content with theme-specific notional tables, charts, and review details before freeze.</p>
    <div class="screen-grid">
      <section class="mini-card">
        <h3>Primary decision</h3>
        <p>Show the main decision supported by this screen with evidence and constraints visible.</p>
      </section>
      <section class="mini-card">
        <h3>Notional data</h3>
        <p>Use synthetic or clearly illustrative values only. No fabricated impact metrics.</p>
      </section>
      <section class="mini-card">
        <h3>Explainability</h3>
        <p>Surface why the system reached this view, prediction, classification, or recommendation.</p>
      </section>
      <section class="mini-card">
        <h3>Next action</h3>
        <p>Make the operator handoff or export path explicit and easy to narrate in a 5-minute demo.</p>
      </section>
    </div>
  `;
  detail.appendChild(card);
}

data.requiredScreens.forEach((screen, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "nav-button";
  button.textContent = screen;
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-button").forEach((node) => node.classList.remove("active"));
    button.classList.add("active");
    renderScreen(index);
  });
  nav.appendChild(button);
});

nav.querySelector("button")?.classList.add("active");
renderScreen(0);
