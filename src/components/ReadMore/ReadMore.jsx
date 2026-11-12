import { useState } from "react";
import "./ReadMore.css";

const ReadMore = ({ text, maxLength }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!text || text === "N/A") {
    return <span className="text-muted">N/A</span>;
  }

  if (text.length <= maxLength) {
    return <span className="text-muted" title={text}>{text}</span>;
  }

  return (
    <div className="read-more-container">
      {!isExpanded ? (
        // COLLAPSED: Single line truncation + Read More button inline
        <span className="text-muted read-more-collapsed">
          {text.slice(0, maxLength)}...{" "}
          <button
            type="button"
            className="read-more-toggle-btn"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(true);
            }}
          >
            Read More
          </button>
        </span>
      ) : (
        // EXPANDED: Full text wraps across multiple lines, pushing the row down vertically
        <div className="read-more-expanded">
          <span className="text-muted read-more-text">{text}</span>
          <button
            type="button"
            className="read-more-toggle-btn show-less-btn"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(false);
            }}
          >
            Show Less
          </button>
        </div>
      )}
    </div>
  );
};

export default ReadMore;