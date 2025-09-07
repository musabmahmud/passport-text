import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { Toaster } from 'sonner'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />{' '}
    <Toaster
      visibleToasts={3}
      richColors
      position='top-right'
      toastOptions={{
        style: {
          width: 'full'
        }
      }}
    />
  </StrictMode>
)
