// Adresse de l' API FastAPI
const API_URL = "http://127.0.0.1:8000";

const counterSpan = document.getElementById("counter");
const statusP = document.getElementById("status");
const plusBtn = document.getElementById("plus");
const minusBtn = document.getElementById("minus");

// Fonction pour récupérer la valeur actuelle du compteur
async function fetchCounter() {
  try {
    statusP.textContent = "Chargement du compteur...";
    const response = await fetch(`${API_URL}/counter`);
    const data = await response.json();
    counterSpan.textContent = data.value;
    statusP.textContent = "";
  } catch (err) {
    console.error(err);
    statusP.textContent = "Erreur lors de la récupération du compteur.";
  }
}


// Fonction générique pour appeler /increment ou /decrement
async function updateCounter(action) {
  try {
    statusP.textContent = "Mise à jour...";
    const response = await fetch(`${API_URL}/${action}`, {
      method: "POST",
    });
    const data = await response.json();
    counterSpan.textContent = data.value;
    statusP.textContent = "";
  } catch (err) {
    console.error(err);
    statusP.textContent = "Erreur lors de la mise à jour du compteur.";
  }
}


// Événements sur les boutons
plusBtn.addEventListener("click", () => updateCounter("increment"));
minusBtn.addEventListener("click", () => updateCounter("decrement"));

// Charger la valeur initiale au chargement de la page
fetchCounter();



async function getCounter() {
  try {
    const response = await fetch(`${API_URL}/counter`);
    const data = await response.json();
    counterSpan.textContent = data.value;  
  } catch (error) {
    console.log("Erreur polling :", error);
  }
}


setInterval(getCounter, 2000); // toutes les 2 secondes

