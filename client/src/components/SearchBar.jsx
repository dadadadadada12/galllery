import React, { useState } from 'react';

const SearchBar = ({ onSearch, variant = 'navbar', placeholder = 'Search photos...' }) => {
  const [query, setQuery] = useState('');

  const handleChange = (e) => {
    const value = e.target.value;
    setQuery(value);
    if (onSearch) onSearch(value);
  };

  const handleClear = () => {
    setQuery('');
    if (onSearch) onSearch('');
  };

  return (
    <div className={`search-bar search-bar-${variant}`}>
      <input
        type="text"
        placeholder={placeholder}
        value={query}
        onChange={handleChange}
        className="search-input"
      />
      {query && (
        <button onClick={handleClear} className="search-clear-btn" title="Clear search">
          ✕
        </button>
      )}
      <span className="search-icon">🔍</span>
    </div>
  );
};
export default SearchBar;