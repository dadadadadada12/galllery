import React from 'react';

const Filters = ({ onFilter }) => (
  <div className="filters">
    <input placeholder="Search..." onChange={(e) => onFilter({ search: e.target.value })} />
  </div>
);
export default Filters;