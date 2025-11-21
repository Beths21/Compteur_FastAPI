from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.staticfiles import StaticFiles
import json

app = FastAPI()

counter = 0
ws_connections: list[WebSocket] = []


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    global counter, ws_connections

    # Accepter la connexion WebSocket
    await websocket.accept()
    ws_connections.append(websocket)
    print("Nouvelle connexion WebSocket")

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

            # Préparer le message JSON
            json_dumped = json.dumps({"counterValue": counter})

            # Envoyer la nouvelle valeur à TOUS les clients connectés
            for ws in ws_connections:
                await ws.send_text(json_dumped)

    except WebSocketDisconnect:
        print("Un client s’est déconnecté")
        ws_connections.remove(websocket)


# Servir ton HTML/CSS/JS depuis le dossier "static"
app.mount("/static", StaticFiles(directory="static"), name="static")
