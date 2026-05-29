import json
import threading
import time


class MapRealtimeBus:
    def __init__(self):
        self._lock = threading.Lock()
        self._version = 0
        self._events = []

    def publish(self, event_type, payload):
        with self._lock:
            self._version += 1
            self._events.append(
                {
                    "id": self._version,
                    "type": event_type,
                    "payload": payload,
                    "timestamp": time.time(),
                }
            )
            self._events = self._events[-200:]
            return self._version

    def since(self, last_event_id):
        with self._lock:
            return [event for event in self._events if event["id"] > last_event_id]

    @property
    def version(self):
        with self._lock:
            return self._version


map_realtime_bus = MapRealtimeBus()


def sse_encode(event):
    return f"id: {event['id']}\nevent: {event['type']}\ndata: {json.dumps(event)}\n\n"
