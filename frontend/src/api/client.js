
export const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001'

async function requestJson(path, options = {}) {
    let response

    try {
        response = await fetch(`${API_BASE_URL}${path}`, options)
    } catch {
        throw new Error(
            `Could not connect to the backend at ${API_BASE_URL}. Check that FastAPI is running.`,
        )
    }

    let data = {}
    try {
        data = await response.json()
    } catch {
        data = {}
    }

    if (!response.ok) {
        const error = new Error(
            data.detail || `The backend returned HTTP ${response.status}.`,
        )
        error.status = response.status
        throw error
    }

    return data
}

export async function getLatestAnalytics(filters = {}) {
    const searchParams = new URLSearchParams()

    for (const [key, value] of Object.entries(filters)) {
        if (value) searchParams.set(key, value)
    }

    const query = searchParams.toString()

    try {
        return await requestJson(`/api/analytics${query ? `?${query}` : ''}`)
    } catch (error) {
        if (error.status === 404) {
            return null
        }
        throw error
    }
}

// Retrieve previous dataset uploads from PostgreSQL.
export function getDatasetHistory() {
    return requestJson('/api/datasets/history')
}

export function uploadDataset(file) {
    const supportedExtension = /\.(csv|xlsx|xls)$/i.test(file.name)

    if (!supportedExtension) {
        throw new Error('Choose a CSV or Excel file (.csv, .xlsx, or .xls).')
    }

    const formData = new FormData()
    formData.append('file', file)

    return requestJson('/api/upload', {
        method: 'POST',
        body: formData,
    })
}

export function getEngagementModelStatus() {
    return requestJson('/api/prediction/model-status')
}

export function predictEngagement(input) {
    return requestJson('/api/prediction', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
    })
}

export function getContentStudioStatus() {
    return requestJson('/api/content-studio/status')
}

export function generateContentStudioResult(feature, input) {
    const paths = {
        captions: '/api/content-studio/captions',
        hashtags: '/api/content-studio/hashtags',
        ideas: '/api/content-studio/ideas',
        improve: '/api/content-studio/improve-caption',
    }

    const path = paths[feature]

    if (!path) {
        throw new Error('Choose a supported Content Studio tool.')
    }

    return requestJson(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
    })
}

export function getBackendHealth() {
    return requestJson('/api/health')
}

