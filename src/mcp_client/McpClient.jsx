// src/mcp_client/McpClient.js
export default class McpClient {
  constructor(url = "ws://127.0.0.1:8765") {
    this.url = url;
    this.socket = null;
    this.pending = {};
    this.idCounter = 1;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket = new WebSocket(this.url);

      this.socket.onopen = () => {
        console.log("✅ Connected to MCP server");
        resolve();   // <-- now you can .then() in App.js
      };

      this.socket.onerror = (err) => {
        console.error("❌ WebSocket error", err);
        reject(err);
      };

      this.socket.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.pending[msg.id]) {
          this.pending[msg.id](msg.result);
          delete this.pending[msg.id];
        }
      };
    });
  }

  initialize() {
    const id = this.idCounter++;
    this.socket.send(
      JSON.stringify({
        jsonrpc: "2.0",
        id,
        method: "initialize",
      })
    );
  }

  callTool(name, args) {
    const id = this.idCounter++;
    const payload = {
      jsonrpc: "2.0",
      id,
      method: "callTool",
      params: { name, arguments: args },
    };
    this.socket.send(JSON.stringify(payload));
    return new Promise((resolve) => {
      this.pending[id] = resolve;
    });
  }
}
