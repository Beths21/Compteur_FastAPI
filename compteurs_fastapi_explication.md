
# Compteurs FastAPI : simple, polling et WebSocket

Ce document décrit les **idées essentielles** du projet de compteur en trois versions, et explique clairement **comment le client et le serveur communiquent** pour chacune.

- Version 1 : compteur simple en HTTP (GET/POST)
- Version 2 : compteur avec **polling** (rafraîchissement régulier)
- Version 3 : compteur en **WebSocket** (temps réel)

---

## 1. Compteur simple (HTTP classique)

### 1.1. Côté serveur (FastAPI)

Dans `main.py` :

- `app = FastAPI()` crée l’application web.
- On ajoute le middleware **CORS** pour autoriser la page web à appeler l’API :
  ```python
  app.add_middleware(
      CORSMiddleware,
      allow_origins=["*"],
      allow_credentials=True,
      allow_methods=["*"],
      allow_headers=["*"],
  )
  ```
- On a une variable globale :
  ```python
  counter = 0
  ```
  C’est la valeur du compteur, stockée en mémoire sur le serveur.  
  **Tous les clients partagent ce même compteur.**

- Routes principales :
  ```python
  @app.get("/counter")
  def get_counter():
      return {"value": counter}

  @app.post("/increment")
  def increment():
      global counter
      counter += 1
      return {"value": counter}

  @app.post("/decrement")
  def decrement():
      global counter
      counter -= 1
      return {"value": counter}
  ```

  - `GET /counter` : renvoie la valeur actuelle du compteur.
  - `POST /increment` : augmente le compteur et renvoie la nouvelle valeur.
  - `POST /decrement` : diminue le compteur et renvoie la nouvelle valeur.

- À la fin, on sert les fichiers HTML/CSS/JS :
  ```python
  app.mount("/", StaticFiles(directory="static", html=True), name="static")
  ```

### 1.2. Côté client (JavaScript)

Dans `index.js` :

- On pointe vers l’API :
  ```javascript
  const API_URL = "http://127.0.0.1:8000";
  ```

- On récupère les éléments de la page :
  ```javascript
  const counterSpan = document.getElementById("counter");
  const statusP = document.getElementById("status");
  const plusBtn = document.getElementById("plus");
  const minusBtn = document.getElementById("minus");
  ```

- Au chargement de la page, on lit la valeur du compteur côté serveur :
  ```javascript
  async function fetchCounter() {
    const response = await fetch(`${API_URL}/counter`);
    const data = await response.json();
    counterSpan.textContent = data.value;
  }

  fetchCounter();
  ```

- Quand l’utilisateur clique sur + ou −, on envoie une requête HTTP **POST** :
  ```javascript
  async function updateCounter(action) {
    const response = await fetch(`${API_URL}/${action}`, { method: "POST" });
    const data = await response.json();
    counterSpan.textContent = data.value;
  }

  plusBtn.addEventListener("click", () => updateCounter("increment"));
  minusBtn.addEventListener("click", () => updateCounter("decrement"));
  ```

### 1.3. Communication client / serveur (version simple)

Exemple avec le bouton **+** :

1. L’utilisateur clique sur **+** dans le navigateur.
2. JavaScript appelle `updateCounter("increment")`.
3. Le navigateur envoie une requête **HTTP POST** vers `http://127.0.0.1:8000/increment`.
4. FastAPI exécute la fonction `increment()`, modifie `counter`, puis renvoie une réponse JSON `"{"value": nouvelle_valeur}"`.
5. Le navigateur lit cette réponse et met à jour le texte affiché.

> **Idée clé :** le serveur ne répond que quand le client lui envoie une requête.  
> Il n’y a pas de mise à jour automatique, seulement à chaque clic ou appel explicite.

---

## 2. Compteur avec polling

Le **polling** consiste à demander régulièrement au serveur :  
« Est‑ce qu’il y a une nouvelle valeur ? »

### 2.1. Côté serveur

Le fichier `main.py` est **identique** à celui du compteur simple.  
On utilise toujours les routes `/counter`, `/increment`, `/decrement`.

### 2.2. Côté client (JavaScript)

On garde le même principe que la version simple, mais on ajoute :

```javascript
async function getCounter() {
  try {
    const response = await fetch(`${API_URL}/counter`);
    const data = await response.json();
    counterSpan.textContent = data.value;
  } catch (error) {
    console.log("Erreur polling :", error);
  }
}

// Appel régulier toutes les 2 secondes
setInterval(getCounter, 2000);
```

- `getCounter()` envoie un **GET /counter**, lit la valeur, et met à jour l’affichage.
- `setInterval(getCounter, 2000)` exécute cette fonction toutes les **2 secondes**.

### 2.3. Communication client / serveur (polling)

Imaginons deux navigateurs ouverts sur la même page :

1. Les deux exécutent `setInterval(getCounter, 2000)` :
   - toutes les 2 secondes, chaque client envoie une requête **GET /counter**.
2. Si un client clique sur **+**, il envoie **POST /increment** comme avant, et la valeur change sur le serveur.
3. L’autre client ne sait pas immédiatement que le compteur a changé, mais :
   - au prochain polling (au bout de max 2 secondes),
   - il envoie un **GET /counter**,
   - et il récupère la nouvelle valeur.

> **Idée clé :** tous les clients finissent par se synchroniser, mais avec un délai (dépendant de l’intervalle du `setInterval`).  
> Le serveur ne pousse rien tout seul : c’est toujours le client qui interroge.

---

## 3. Compteur WebSocket (temps réel)

Avec WebSocket, on change de modèle :  
on ouvre une **connexion persistante** entre le client et le serveur, dans les deux sens.

### 3.1. Côté serveur (FastAPI)

Dans `main.py` :

```python
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
import json

app = FastAPI()

counter = 0
ws_connections: list[WebSocket] = []

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    global counter, ws_connections

    await websocket.accept()
    ws_connections.append(websocket)

    # Envoyer la valeur actuelle au nouveau client
    await websocket.send_text(json.dumps({"counterValue": counter}))

    try:
        while True:
            # Le client envoie "inc" ou "dec"
            data = await websocket.receive_text()

            if data == "inc":
                counter += 1
            elif data == "dec":
                counter -= 1

            json_dumped = json.dumps({"counterValue": counter})

            # Diffuser la nouvelle valeur à tous les clients connectés
            for ws in ws_connections:
                await ws.send_text(json_dumped)

    except WebSocketDisconnect:
        ws_connections.remove(websocket)

app.mount("/static", StaticFiles(directory="static"), name="static")
```

Points importants :

- `ws_connections` contient la liste de tous les clients connectés en WebSocket.
- Quand un client se connecte :
  - on accepte la connexion,
  - on l’ajoute à la liste,
  - on lui envoie **immédiatement** la valeur courante du compteur.
- Dans la boucle `while True` :
  - on reçoit des messages texte : `"inc"` ou `"dec"`,
  - on modifie `counter`,
  - puis on **envoie la nouvelle valeur à tous les clients** dans `ws_connections`.

> **Idée clé :** le serveur peut maintenant **pousser** les mises à jour vers les clients dès que quelque chose change, sans attendre un polling.

### 3.2. Côté client (JavaScript)

Dans `index.js` :

```javascript
const counterSpan = document.getElementById("counter");
const statusP = document.getElementById("status");
const plusBtn = document.getElementById("plus");
const minusBtn = document.getElementById("minus");

// Connexion WebSocket
const ws = new WebSocket("ws://127.0.0.1:8000/ws");

// Connexion ouverte
ws.onopen = () => {
  statusP.textContent = "Connecté en temps réel ✔";
};

// Réception d'un message du serveur
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  if (typeof data.counterValue !== "undefined") {
    counterSpan.textContent = data.counterValue;
  }
};

// Erreur / fermeture
ws.onerror = () => {
  statusP.textContent = "Erreur WebSocket";
};

ws.onclose = () => {
  statusP.textContent = "Déconnecté du serveur";
};

// Clic sur +
plusBtn.addEventListener("click", () => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send("inc");
  }
});

// Clic sur -
minusBtn.addEventListener("click", () => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send("dec");
  }
});
```

Fonctionnement :

- Le client ouvre une connexion WebSocket vers `ws://127.0.0.1:8000/ws`.
- Quand le serveur envoie un message JSON avec `counterValue`, l’événement `onmessage` est appelé et on met à jour l’affichage.
- Quand l’utilisateur clique sur **+** ou **−** :
  - le client envoie simplement `"inc"` ou `"dec"` au serveur via WebSocket,
  - le serveur met à jour le compteur et **diffuse** la nouvelle valeur à tous les clients.

### 3.3. Communication client / serveur (WebSocket)

Scénario :

1. Plusieurs navigateurs se connectent → chacun ouvre une WebSocket vers `/ws`.
2. Le serveur ajoute chaque connexion à `ws_connections` et envoie la valeur initiale.
3. Un utilisateur clique sur **+** :
   - son navigateur envoie `"inc"` sur la WebSocket.
4. Le serveur reçoit `"inc"`, met `counter += 1`, puis envoie la nouvelle valeur à **tous** les clients.
5. Tous les navigateurs reçoivent le message presque instantanément et mettent leur compteur à jour.

> **Idée clé :** le temps réel est obtenu car le serveur envoie directement les updates dès que le compteur change, sans timer côté client.

---

## 4. Synthèse des trois approches

| Version             | Technologie principale | Qui déclenche la mise à jour ?             | Quand l'affichage change ?                          |
|---------------------|------------------------|--------------------------------------------|-----------------------------------------------------|
| Compteur simple     | HTTP GET / POST        | Le client (clics de l’utilisateur)         | À chaque requête envoyée manuellement               |
| Compteur polling    | HTTP + `setInterval`   | Le client (clics + requêtes périodiques)   | Au clic et à chaque intervalle de polling (2s ici)  |
| Compteur WebSocket  | WebSocket bidirectionnel | Le client ouvre la connexion, puis messages dans les deux sens | Dès que le serveur envoie une nouvelle valeur |

En résumé :

- **Compteur simple** : idéal pour comprendre la base FastAPI + fetch.
- **Polling** : permet à plusieurs clients d’être synchronisés, mais avec délai et des requêtes répétitives.
- **WebSocket** : solution la plus élégante pour le temps réel, sans polling, très utile pour des applications interactives (chat, dashboards, jeux, etc.).
