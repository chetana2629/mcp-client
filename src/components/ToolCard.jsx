import React from "react";

function ToolCard({ title, children }) {
  return (
    <div className="tool-card">
      <h3>{title}</h3>
      <div className="content">{children}</div>
    </div>
  );
}

export default ToolCard;
