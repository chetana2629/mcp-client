import asyncio
import json
from pathlib import Path
from datetime import datetime
import websockets
import requests

# -------------------------------
# Config
# -------------------------------
HOST = "127.0.0.1"
PORT = 8765
DOCUMENTS_DIR = Path(__file__).parent / "documents"
DOCUMENTS_DIR.mkdir(exist_ok=True)

# Change model if you like (must exist in Ollama: `ollama run <model>`)
OLLAMA_MODEL = "phi3"
OLLAMA_CHAT_URL = "http://127.0.0.1:11434/api/chat"

# Simple demo weather table (extend or wire to your API if you want)
DEMO_WEATHER = {
    "nashik": {"temp_c": 25, "condition": "Sunny ☀️"},
    "mumbai": {"temp_c": 29, "condition": "Humid 🌤"},
    "pune": {"temp_c": 24, "condition": "Clear 🌙"},
    "delhi": {"temp_c": 33, "condition": "Hot 🔥"},
}

# -------------------------------
# Helpers
# -------------------------------
def jsonrpc_result(request_id, result):
    return {
        "jsonrpc": "2.0",
        "id": request_id,
        "result": result,
    }


def jsonrpc_error(request_id, code, message):
    return {
        "jsonrpc": "2.0",
        "id": request_id,
        "error": {"code": code, "message": message},
    }


def list_documents_by_ext(ext: str):
    if not ext.startswith("."):
        ext = f".{ext}"
    return [f.name for f in DOCUMENTS_DIR.glob(f"*{ext}")]


def read_document(filename: str):
    path = DOCUMENTS_DIR / filename
    if path.exists() and path.is_file():
        return path.read_text(encoding="utf-8", errors="replace")
    return f"File '{filename}' not found."


def get_server_time():
    return datetime.now().isoformat(timespec="seconds")


def get_weather_city(city: str):
    if not city:
        return "Please provide a city."
    try:
        r = requests.get(f"https://wttr.in/{city}?format=3", timeout=5)
        return r.text.strip()
    except Exception as e:
        return f"Weather API error: {str(e)}"



def ask_local_llm(prompt: str):
    try:
        resp = requests.post(
            OLLAMA_CHAT_URL,
            json={
                "model": OLLAMA_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "stream": False,
            },
            timeout=60,
        )
        resp.raise_for_status()
        data = resp.json()
        return data.get("message", {}).get("content", "").strip() or "No response."
    except Exception as e:
        return f"LLM error: {e}"

# -------------------------------
# WebSocket / JSON-RPC server
# -------------------------------
async def handle_connection(websocket):
    async for message in websocket:
        try:
            request = json.loads(message)
        except json.JSONDecodeError:
            await websocket.send(json.dumps(jsonrpc_error(None, -32700, "Parse error")))
            continue

        method = request.get("method")
        req_id = request.get("id")

        # ---- initialize
        if method == "initialize":
            response = jsonrpc_result(
                req_id,
                {
                    "serverInfo": {"name": "MyMCPServer", "version": "1.1"},
                    "tools": [
                        {
                            "name": "list_documents",
                            "description": "List all document filenames by extension",
                            "inputSchema": {
                                "type": "object",
                                "properties": {"extension": {"type": "string"}},
                                "required": ["extension"],
                            },
                        },
                        {
                            "name": "read_file",
                            "description": "Read a file from the documents folder",
                            "inputSchema": {
                                "type": "object",
                                "properties": {"filename": {"type": "string"}},
                                "required": ["filename"],
                            },
                        },
                        {
                            "name": "get_time",
                            "description": "Get current server time (ISO)",
                            "inputSchema": {"type": "object", "properties": {}},
                        },
                        {
                            "name": "get_weather",
                            "description": "Get simple demo weather for a city",
                            "inputSchema": {
                                "type": "object",
                                "properties": {"city": {"type": "string"}},
                                "required": ["city"],
                            },
                        },
                        {
                            "name": "ask_llm",
                            "description": "Ask a question to the local Ollama LLM",
                            "inputSchema": {
                                "type": "object",
                                "properties": {"prompt": {"type": "string"}},
                                "required": ["prompt"],
                            },
                        },
                    ],
                },
            )
            await websocket.send(json.dumps(response))
            continue

        # ---- callTool
        if method == "callTool":
            try:
                tool = request["params"]["name"]
                args = request["params"].get("arguments", {}) or {}
            except Exception:
                await websocket.send(
                    json.dumps(jsonrpc_error(req_id, -32602, "Invalid params"))
                )
                continue

            try:
                if tool == "list_documents":
                    ext = args.get("extension", "")
                    result = list_documents_by_ext(ext)

                elif tool == "read_file":
                    filename = args.get("filename", "")
                    if not filename:
                        raise ValueError("Missing 'filename'")
                    result = read_document(filename)

                elif tool == "get_time":
                    result = get_server_time()

                elif tool == "get_weather":
                    city = args.get("city", "")
                    result = get_weather_city(city)

                elif tool == "ask_llm":
                    prompt = args.get("prompt", "")
                    if not prompt:
                        raise ValueError("Missing 'prompt'")
                    result = ask_local_llm(prompt)

                else:
                    result = f"Unknown tool: {tool}"

                await websocket.send(json.dumps(jsonrpc_result(req_id, result)))

            except Exception as e:
                await websocket.send(
                    json.dumps(jsonrpc_error(req_id, -32000, f"Tool error: {e}"))
                )
            continue

        # ---- unknown method
        await websocket.send(
            json.dumps(jsonrpc_error(req_id, -32601, f"Method not found: {method}"))
        )

async def main():
    async with websockets.serve(handle_connection, HOST, PORT):
        print(f"🚀 MCP WebSocket server running on ws://{HOST}:{PORT}")
        await asyncio.Future()  # run forever

if __name__ == "__main__":
    asyncio.run(main())
