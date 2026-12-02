const API_BASE_URL = 'http://127.0.0.1:8000/api'

function getLoginApiBaseUrl() {
    return window.location.protocol + '//' + window.location.hostname + ':8002/api'
}

// Reference: (https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
export async function getBackendHealth(signal) {
    const response = await fetch(`${API_BASE_URL}/health`, {signal})
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
    }
    return response.json()
}

export async function submitChallengeAnswer(challengeId, code) {
    const response = await fetch(`${API_BASE_URL}/challenge-submissions`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({challenge_id: challengeId, code}),
    })
    if (!response.ok) {
        throw new Error('Answer submission failed')
    }
    return response.json()
}


//Signed-in user
//Returns {username, role}; role is 'Student' or 'Admin'
// Reference: (https://fastapi.tiangolo.com/tutorial/cors/)
// Reference: Learned how to send the login cookie with a request from MDN (https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch#including_credentials);
export async function getCurrentUser(signal) {
    const response = await fetch(getLoginApiBaseUrl() + '/me', {credentials: 'include', signal})
    if (!response.ok) {
        const error = new Error('HTTP ' + response.status)
        error.status = response.status
        throw error
    }
    return response.json()
}

//Buy a building version, e.g. 'libraryIIa'. Returns the updated {resources, buildings}
export async function purchaseBuilding(buildingId) {
    const response = await fetch(getLoginApiBaseUrl() + '/kingdom/purchase', {
        method: 'POST',
        credentials: 'include',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({building_id: buildingId}),
    })
    const body = await response.json().catch(() => ({}))
    if (!response.ok) {
        //Refused purchases send {message, missing}; other errors send a plain message
        const message = body.detail?.message ?? (typeof body.detail === 'string' ? body.detail : 'HTTP ' + response.status)
        const error = new Error(message)
        error.status = response.status
        error.missing = body.detail?.missing ?? null
        throw error
    }
    return body
}

//Kingdom State
export async function getKingdomState(signal){
        const response = await fetch(getLoginApiBaseUrl() + '/kingdom-state', {
            credentials: 'include', signal, cache: 'no-store'})
    if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const detail = Array.isArray(body.detail)
            ? body.detail.map(problem => problem.loc.at(-1) + ': ' + problem.msg).join(', ')
            : body.detail
        const error = new Error(detail || 'HTTP ' + response.status)
        error.status = response.status
        throw error
    }
    return response.json()
}

//Save the user's current resources and buildings
export async function saveKingdomState(state, signal){
    const response = await fetch(getLoginApiBaseUrl() + '/kingdom-state', {
        method: 'PUT',
        credentials: 'include',
        signal,
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({resources: state.resources, buildings: state.buildings}),
    })
    if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const detail = Array.isArray(body.detail)
            ? body.detail.map(problem => problem.loc.at(-1) + ': ' + problem.msg).join(', ')
            : body.detail
        const error = new Error(detail || 'HTTP ' + response.status)
        error.status = response.status
        throw error
    }
    return response.json()
}

// ---------- Tutorial completion progress ----------

async function tutorialProgressRequest(options = {}) {
    const response = await fetch(getLoginApiBaseUrl() + '/tutorial-progress', {
        credentials: 'include',
        ...options,
    })
    if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const detail = Array.isArray(body.detail)
            ? body.detail.map(problem => problem.loc.at(-1) + ': ' + problem.msg).join(', ')
            : body.detail
        throw new Error(detail || 'HTTP ' + response.status)
    }
    return response.json()
}

export function getTutorialProgress() {
    return tutorialProgressRequest()
}

export function markTutorialCompleted(tutorialId) {
    return tutorialProgressRequest({
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({tutorial_id: tutorialId}),
    })
}

// ---------- Minigame completion progres ----------

async function minigameProgressRequest(options = {}){
	const response = await fetch(getLoginApiBaseUrl() + '/minigame-progress', {
        credentials: 'include',
        ...options,
    })
	if (!response.ok) {
        const body = await response.json().catch(() => ({}))
        const detail = Array.isArray(body.detail)
            ? body.detail.map(problem => problem.loc.at(-1) + ': ' + problem.msg).join(', ')
            : body.detail
        throw new Error(detail || 'HTTP ' + response.status)
    }
    return response.json()
}

export function getMinigameProgress() {
    return minigameProgressRequest()
}

export function markMinigameCompleted(minigameId) {
    return minigameProgressRequest({
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({minigame_id: minigameId}),
    })
}

// ---------- Coding questions (administrator question management) ----------

async function questionRequest(path, options = {}) { // Sends a request and turns API errors into readable messages.
	const response = await fetch(`${API_BASE_URL}/coding-questions${path}`, {
		headers: {'Content-Type': 'application/json'},
		...options,
	})
	if (!response.ok) {
		const body = await response.json().catch(() => ({}))
		const detail = Array.isArray(body.detail)
			? body.detail.map(problem => `${problem.loc.at(-1)}: ${problem.msg}`).join(', ')
			: body.detail
		throw new Error(detail || `HTTP ${response.status}`)
	}
	return response.status === 204 ? null : response.json()
}

export function getCodingQuestions() {
	return questionRequest('')
}

// Questions for the student's current tier, worked out from the challenges they have completed.
export function getProgressionQuestions() {
    return questionRequest('/progression', {credentials: 'include'})
}

// Changing questions sends the login cookie so the gateway can check the user is an administrator.
export function createCodingQuestion(question) {
	return questionRequest('', {method: 'POST', body: JSON.stringify(question), credentials: 'include'})
}

export function updateCodingQuestion(id, changes) {
	return questionRequest(`/${id}`, {method: 'PATCH', body: JSON.stringify(changes), credentials: 'include'})
}

export function deleteCodingQuestion(id) {
	return questionRequest(`/${id}`, {method: 'DELETE', credentials: 'include'})
}
