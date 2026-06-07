import React from 'react';

const ShareButtons = ({ photo }) => (
  <div className="share-buttons">
    <button onClick={() => navigator.clipboard?.writeText(window.location.href)}>Copy Link</button>
  </div>
);
export default ShareButtons;