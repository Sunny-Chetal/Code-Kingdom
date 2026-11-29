import KingdomDashboard from './pages/KingdomDashboard'
import AdminQuestions from './pages/AdminQuestions'
import RequireAdmin from './features/admin/RequireAdmin'

export default function App() {
    // The administrator question page lives at http://localhost:5173/admin and is only for admins.
    if (window.location.pathname === '/admin') {
        return (
            <RequireAdmin>
                <AdminQuestions />
            </RequireAdmin>
        )
    }
    return <KingdomDashboard />
}
