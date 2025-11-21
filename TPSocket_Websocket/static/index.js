const counterSpan = document.getElementById("counter");
const statusP = document.getElementById("status");
const plusBtn = document.getElementById("plus");
const minusBtn = document.getElementById("minus");

// Connexion WebSocket au serveur FastAPI
const ws = new WebSocket("ws://127.0.0.1:8000/ws");

// Quand la connexion WebSocket est ouverte
ws.onopen = () => {
  console.log("WebSocket connecté");
  statusP.textContent = "Connecté en temps réel ✔";
};

// Quand on reçoit un message du serveur (nouvelle valeur du compteur)
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (typeof data.counterValue !== "undefined") {
    counterSpan.textContent = data.counterValue;
  }
};

// Gestion des erreurs
ws.onerror = (event) => {
  console.error("Erreur WebSocket :", event);
  statusP.textContent = "Erreur WebSocket";
};

// Quand la connexion est fermée
ws.onclose = () => {
  console.log("WebSocket fermé");
  statusP.textContent = "Déconnecté du serveur";
};

// Clic sur +
plusBtn.addEventListener("click", () => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send("inc"); // on envoie l'action au serveur
  }
});

// Clic sur -
minusBtn.addEventListener("click", () => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send("dec");
  }
});
