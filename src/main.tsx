import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles/global.css'
import 'maplibre-gl/dist/maplibre-gl.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode><App /></React.StrictMode>,
)

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let hadController = Boolean(navigator.serviceWorker.controller)
    let refreshing = false

    // Reload an already-open PWA once an updated worker takes control.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return
      refreshing = true
      window.location.reload()
    })

    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, {
      updateViaCache: 'none',
    }).then((registration) => {
      // Check immediately, periodically, and whenever connectivity returns.
      void registration.update().catch(() => {})
      window.setInterval(() => {
        if (navigator.onLine) void registration.update().catch(() => {})
      }, 60 * 60 * 1000)

      window.addEventListener('online', () => {
        void registration.update().catch(() => {})
      })
    }).catch(console.error)
  })
}
