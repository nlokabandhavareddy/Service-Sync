from fastapi import WebSocket
from typing import Dict, List


class ConnectionManager:

    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(
        self,
        websocket: WebSocket,
        booking_id: int
    ):
        await websocket.accept()

        if booking_id not in self.active_connections:
            self.active_connections[booking_id] = []

        self.active_connections[booking_id].append(websocket)

    def disconnect(
        self,
        websocket: WebSocket,
        booking_id: int
    ):
        if booking_id in self.active_connections:

            if websocket in self.active_connections[booking_id]:
                self.active_connections[booking_id].remove(websocket)

            if not self.active_connections[booking_id]:
                del self.active_connections[booking_id]

    async def broadcast(
        self,
        message: dict,
        booking_id: int
    ):
        if booking_id not in self.active_connections:
            return

        disconnected = []

        for connection in self.active_connections[booking_id]:
            try:
                await connection.send_json(message)
            except Exception:
                disconnected.append(connection)

        for connection in disconnected:
            self.disconnect(
                connection,
                booking_id
            )


manager = ConnectionManager()