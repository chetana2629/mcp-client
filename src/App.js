// src/App.js
import React, { useEffect, useState } from "react";
import McpClient from "./mcp_client/McpClient";
import Sidebar from "./components/Sidebar";
import ToolCard from "./components/ToolCard";
import Chat from "./components/Chat";
import "./App.css";

function App() {
  const [client, setClient] = useState(null);
  const [output, setOutput] = useState("");
  const [chatHistory, setChatHistory] = useState([]);

  useEffect(() => {
    const mcp = new McpClient();
    mcp.connect().then(() => {
      mcp.initialize();
      setClient(mcp);
    });
  }, []);

  // Generic function to call MCP tools
  const callTool = async (tool, args = {}) => {
    if (!client) return;
    const result = await client.callTool(tool, args);
    setOutput(JSON.stringify(result, null, 2));
    return result;
  };

  // Handle chat messages
  const handleChatSend = async (message) => {
    setChatHistory((prev) => [...prev, { role: "user", content: message }]);

    let reply = "🤔 I don’t know yet.";

    try {
      if (message.toLowerCase().includes("weather")) {
        const city = message.split(" ").pop();
        const result = await callTool("get_weather", { city });
        reply = `🌤 Weather in ${city}: ${JSON.stringify(result)}`;
      } else if (message.toLowerCase().includes("time")) {
        const result = await callTool("get_time", {});
        reply = `🕒 Current server time is: ${result}`;
      } else if (message.toLowerCase().includes("list")) {
        const result = await callTool("list_documents", { extension: ".txt" });
        reply = `📂 Documents found: ${result.join(", ")}`;
      } else if (message.toLowerCase().includes("read")) {
        const parts = message.split(" ");
        const filename = parts[parts.length - 1];
        const result = await callTool("read_file", { filename });
        reply = `📖 Content of ${filename}: ${result}`;
      } else {
        // ✅ default fallback → ask LLM
        const result = await callTool("ask_llm", { prompt: message });
        reply = `🤖 ${result}`;
      }
    } catch (err) {
      reply = `⚠️ Error: ${err.message}`;
    }

    setChatHistory((prev) => [...prev, { role: "assistant", content: reply }]);
  };

  return (
    <div className="dashboard">
      <Sidebar callTool={callTool} />
      <main className="main">
        <h1>MCP Dashboard 🚀</h1>

        <ToolCard title="💬 Chat with MCP">
          <div
            className="chat-box"
            style={{
              minHeight: "200px",
              marginBottom: "10px",
              overflowY: "auto",
              padding: "10px",
              background: "#1e1e2f",
              borderRadius: "10px",
            }}
          >
            {chatHistory.map((msg, idx) => (
              <p
                key={idx}
                style={{
                  color: msg.role === "user" ? "#fff" : "#4dd0e1",
                  margin: "5px 0",
                }}
              >
                <b>{msg.role === "user" ? "You:" : "MCP:"}</b> {msg.content}
              </p>
            ))}
          </div>
          <Chat onSend={handleChatSend} />
        </ToolCard>

        <ToolCard title="⚙️ Raw Output">
          {(() => {
            try {
              const parsed = JSON.parse(output);
              if (Array.isArray(parsed)) {
                return (
                  <ul>
                    {parsed.map((doc, i) => (
                      <li key={i}>
                        📄 {doc}{" "}
                        <button
                          onClick={() =>
                            callTool("read_file", { filename: doc })
                          }
                        >
                          Read
                        </button>
                      </li>
                    ))}
                  </ul>
                );
              }
            } catch (e) {
              // not JSON → fall through
            }
            return <pre>{output}</pre>;
          })()}
        </ToolCard>
      </main>
    </div>
  );
}

export default App;
