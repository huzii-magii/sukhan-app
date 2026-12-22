import '@fontsource/noto-nastaliq-urdu/arabic-400.css';
import '@fontsource/noto-nastaliq-urdu/arabic-500.css';
import '@fontsource/noto-nastaliq-urdu/arabic-600.css';
import '@fontsource/noto-nastaliq-urdu/arabic-700.css';
import '@fontsource/noto-nastaliq-urdu/latin-400.css';
import '@fontsource/noto-nastaliq-urdu/latin-500.css';
import '@fontsource/noto-nastaliq-urdu/latin-600.css';
import '@fontsource/noto-nastaliq-urdu/latin-700.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import {isNativeApp} from './native/sukhan';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

// Offline support for the web version. The Android app already holds all its files.
if (import.meta.env.PROD && !isNativeApp && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // The app still works online if registration fails.
    });
  });
}
