import React from 'react';
import ReactDOM from 'react-dom';
import './index.css';
import App from './App';

// NOTE: BrowserRouter is managed inside App.tsx — do not wrap here too.
ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById('root')
);