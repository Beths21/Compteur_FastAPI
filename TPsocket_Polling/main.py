from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# Autoriser les requêtes venant de la page HTML (CORS)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # pour les tests, on ouvre à tout
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Petit compteur en mémoire
counter = 0

@app.get("/counter")
def get_counter():
    """Retourne la valeur actuelle du compteur."""
    return {"value": counter}

@app.post("/increment")
def increment():
    """Incrémente le compteur de 1."""
    global counter
    counter += 1
    return {"value": counter}

@app.post("/decrement")
def decrement():
    """Décrémente le compteur de 1."""
    global counter
    counter -= 1
    return {"value": counter}


app.mount("/", StaticFiles(directory="static", html=True), name="static")

# @app.get("/")
# def root():
#     return {"message": "Bienvenue dans mon premier serveur FastAPI 🚀"}

# # Route avec paramètre
# @app.get("/hello/{name}")
# def say_hello(name: str):
#     return {"message": f"Salut {name}, bienvenue dans ton API FastAPI 🎉"}