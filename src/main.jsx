import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import AdminApp from './admin/AdminApp.jsx'
import AdminLogin from './admin/AdminLogin.jsx'
import './index.css'

// /admin shows the admin page; every other address shows the public page
const isAdmin = window.location.pathname.startsWith('/admin')

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isAdmin ? <AdminLogin><AdminApp /></AdminLogin> : <App />}
  </React.StrictMode>,
)
