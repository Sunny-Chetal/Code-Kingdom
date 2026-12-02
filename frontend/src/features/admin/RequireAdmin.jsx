import {useEffect, useState} from 'react'
import {getCurrentUser} from '../../services/api'
// Reference: Learned how to check the user's role when the page loads from the React docs (https://react.dev/reference/react/useEffect)
// Only shows its children to signed-in administrators; everyone else gets a message instead.
export default function RequireAdmin({children}) {
	const [status, setStatus] = useState('loading') // loading, admin, student, or signed-out

	useEffect(() => {
		const controller = new AbortController()
		getCurrentUser(controller.signal)
			.then(user => setStatus(user.role === 'Admin' ? 'admin' : 'student'))
			.catch(() => {
				if (!controller.signal.aborted) {
					setStatus('signed-out')
				}
			})
		return () => controller.abort()
	}, [])

	if (status === 'admin') {
		return children
	}

	// Keep the same hostname so the login session works with the portal.
	const signInUrl = window.location.protocol + '//' + window.location.hostname + ':8002/login'
	const messages = {
		'loading': 'Checking your account...',
		'student': 'Only administrators can open the admin dashboard.',
		'signed-out': 'Sign in with an administrator account to open the admin dashboard.',
	}

	return (
		<main className="min-h-dvh bg-slate-900 px-4 py-8 text-slate-100">
			<div className="mx-auto max-w-md space-y-4">
				<p role="status">{messages[status]}</p>
				{status === 'student' && <a href="/" className="underline">Back to kingdom</a>}
				{status === 'signed-out' && <a href={signInUrl} className="underline">Sign in</a>}
			</div>
		</main>
	)
}
