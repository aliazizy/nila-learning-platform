import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <div role="note" style={{ position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 99999, padding: '8px 16px', background: '#12332b', color: '#fff', font: '12px system-ui', textAlign: 'center' }}>
      Portfolio demo — fictional learners, progress and feedback. Not a live tutoring or safeguarding service.
    </div>
    <App />
  </StrictMode>,
);
