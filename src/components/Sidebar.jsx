// src/components/Sidebar.js
import React, { useState } from "react";

function Sidebar({ callTool }) {
  const [city, setCity] = useState("");
  const [url, setUrl] = useState("");

  return (
    <aside className="sidebar">
      <h2>🛠 Tools</h2>

      {/* List Documents */}
      <button onClick={() => callTool("list_documents", { extension: ".txt" })}>
        📂 List Documents
      </button>

      {/* Get Time */}
      <button onClick={() => callTool("get_time", {})}>⏰ Get Time</button>

      {/* Get Weather */}
      <div className="input-group">
        <input
          type="text"
          placeholder="Enter city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <button onClick={() => callTool("get_weather", { city })}>
          🌤 Get Weather
        </button>
      </div>

      {/* System Info */}
      <button onClick={() => callTool("system_info", {})}>💻 System Info</button>

      {/* Fetch URL */}
      <div className="input-group">
        <input
          type="text"
          placeholder="Enter URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
        <button onClick={() => callTool("fetch_url", { url })}>
          🔗 Fetch URL
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
