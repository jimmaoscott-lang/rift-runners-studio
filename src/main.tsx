import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { CrashScreen } from './components/CrashScreen'; // S-604
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/cinzel/latin-800.css';
import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-600.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <CrashScreen>
    <App />
  </CrashScreen>
);
