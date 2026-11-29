
import { useEffect, useState } from 'react'
import {
    getLatestAnalytics,
    getBackendHealth,
    getContentStudioStatus,
    getEngagementModelStatus,
} from '../api/client.js'

function StatusItem({ title, description, status, loading }) {
    const isHealthy = status === 'healthy'
    const isError = status === 'error'

    return (
        <div className="flex flex-col gap-2 rounded-lg border border-slate-200 p-4 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <h4 className="text-sm font-semibold text-slate-800 dark:text-white">
                    {title}
                </h4>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {description}
                </p>
            </div>

            <span className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                loading
                    ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    : isHealthy
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : isError
                            ? 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300'
                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
            }`}>
                {loading ? 'Checking...' : isHealthy ? 'Healthy' : isError ? 'Unavailable' : 'Not configured'}
            </span>
        </div>
    )
}

function SettingsPage({ preferences, onPreferencesChange }) {
    const [platforms, setPlatforms] = useState([])
    const [loadingPlatforms, setLoadingPlatforms] = useState(true)

    const [systemStatus, setSystemStatus] = useState({
        backend: null,
        gemini: null,
        prediction: null,
    })

    const [loadingStatus, setLoadingStatus] = useState(true)
    const [lastChecked, setLastChecked] = useState(null)

    useEffect(() => {
        let isCurrent = true

        getLatestAnalytics()
            .then((data) => {
                if (isCurrent) {
                    setPlatforms(data?.filter_options?.platforms ?? [])
                }
            })
            .catch(() => {
                if (isCurrent) setPlatforms([])
            })
            .finally(() => {
                if (isCurrent) setLoadingPlatforms(false)
            })

        return () => {
            isCurrent = false
        }
    }, [])

    async function checkSystemStatus() {
        setLoadingStatus(true)

        const [backendResult, geminiResult, predictionResult] =
            await Promise.allSettled([
                getBackendHealth(),
                getContentStudioStatus(),
                getEngagementModelStatus(),
            ])

        setSystemStatus({
            backend: backendResult.status === 'fulfilled'
                ? backendResult.value
                : null,
            gemini: geminiResult.status === 'fulfilled'
                ? geminiResult.value
                : null,
            prediction: predictionResult.status === 'fulfilled'
                ? predictionResult.value
                : null,
        })

        setLastChecked(new Date())
        setLoadingStatus(false)
    }

    useEffect(() => {
        checkSystemStatus()
    }, [])

    function updatePreference(key, value) {
        onPreferencesChange((current) => ({
            ...current,
            [key]: value,
        }))
    }

    const selectClass =
        'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'

    const backendHealthy = systemStatus.backend?.status === 'ok'
    const geminiConfigured = systemStatus.gemini?.configured === true

    const predictionStatus = systemStatus.prediction?.status
    const predictionHealthy = predictionStatus === 'ready'

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                    Settings
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Manage your dashboard preferences and monitor system status.
                </p>
            </div>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        Dashboard Preferences
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Customize how your dashboard displays social media analytics.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            Default Social Media Platform
                        </label>
                        <select
                            className={selectClass}
                            value={preferences.defaultPlatform}
                            onChange={(event) =>
                                updatePreference('defaultPlatform', event.target.value)
                            }
                            disabled={loadingPlatforms}
                        >
                            <option value="All platforms">All platforms</option>
                            {platforms.map((platform) => (
                                <option key={platform} value={platform}>
                                    {platform}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            Default Date Range
                        </label>
                        <select
                            className={selectClass}
                            value={preferences.dateRange}
                            onChange={(event) =>
                                updatePreference('dateRange', event.target.value)
                            }
                        >
                            <option value="7">Last 7 days</option>
                            <option value="30">Last 30 days</option>
                            <option value="90">Last 90 days</option>
                            <option value="all">All time</option>
                        </select>
                    </div>
                </div>

                <div className="mt-5">
                    <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                        Appearance
                    </label>

                    <div className="flex flex-wrap gap-3">
                        {['light', 'dark'].map((theme) => (
                            <button
                                key={theme}
                                type="button"
                                onClick={() => updatePreference('theme', theme)}
                                className={`rounded-lg border px-5 py-2 text-sm font-medium capitalize transition ${
                                    preferences.theme === theme
                                        ? 'border-violet-600 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-500/15 dark:text-violet-300'
                                        : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                                }`}
                            >
                                {theme}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                            API & System Status
                        </h3>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                            Live checks for your backend, AI configuration, and ML model.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={checkSystemStatus}
                        disabled={loadingStatus}
                        className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loadingStatus ? 'Checking...' : 'Refresh Status'}
                    </button>
                </div>

                <div className="space-y-3">
                    <StatusItem
                        title="FastAPI Backend"
                        description="Checks whether the SocialPulse AI backend health endpoint responds."
                        loading={loadingStatus}
                        status={
                            systemStatus.backend === null
                                ? 'error'
                                : backendHealthy ? 'healthy' : 'error'
                        }
                    />

                    <StatusItem
                        title="Gemini Configuration"
                        description={
                            systemStatus.gemini?.message ||
                            'Checks whether the Gemini API key and model are configured.'
                        }
                        loading={loadingStatus}
                        status={
                            systemStatus.gemini === null
                                ? 'error'
                                : geminiConfigured ? 'healthy' : 'warning'
                        }
                    />

                    <StatusItem
                        title="Engagement Prediction Model"
                        description={
                            systemStatus.prediction?.message ||
                            'Checks the current machine learning model state.'
                        }
                        loading={loadingStatus}
                        status={
                            systemStatus.prediction === null
                                ? 'error'
                                : predictionHealthy ? 'healthy' : 'warning'
                        }
                    />
                </div>

                {systemStatus.gemini?.model && (
                    <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                        Gemini model: {systemStatus.gemini.model}
                    </p>
                )}

                {systemStatus.prediction?.model_name && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Prediction model: {systemStatus.prediction.model_name}
                    </p>
                )}

                {systemStatus.prediction?.training_records !== undefined && (
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                        Training records: {systemStatus.prediction.training_records}
                    </p>
                )}

                {lastChecked && (
                    <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">
                        Last checked: {lastChecked.toLocaleTimeString()}
                    </p>
                )}

                <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                    Note: Gemini status indicates configuration, not a live API connectivity test.
                </p>
            </section>
        </div>
    )
}

export default SettingsPage

