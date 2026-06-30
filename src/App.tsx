import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthListener } from '@/hooks/useAuth'
import { ProtectedRoute } from '@/components/layout/ProtectedRoute'
import { AppShell } from '@/components/layout/AppShell'
import { Login } from '@/pages/auth/Login'
import { Signup } from '@/pages/auth/Signup'
import { Dashboard } from '@/pages/Dashboard'
import { NewRoom } from '@/pages/rooms/NewRoom'
import { RoomView } from '@/pages/rooms/RoomView'
import { JoinRoom } from '@/pages/rooms/JoinRoom'

export default function App() {
  useAuthListener()

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/join/:code" element={<JoinRoom />} />

      {/* Protected routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/rooms/new" element={<NewRoom />} />
          <Route path="/room/:roomId" element={<RoomView />} />
        </Route>
      </Route>

      {/* Default redirect */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}
