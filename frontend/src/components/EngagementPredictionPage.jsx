import { useEffect, useState } from 'react'
import { AlertCircle, Brain, Info, Sparkles } from 'lucide-react'
import { getEngagementModelStatus, predictEngagement } from '../api/client.js'

const fieldClass = 'mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400'

function MetricValue({ label, value }) {
    return (
        <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-3">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
            <p className="mt-1 text-sm font-semibold text-slate-800">{value}</p>
        </div>
    )
}

function EngagementPredictionPage() {
    const [modelStatus, setModelStatus] = useState(null)
    const [isLoadingStatus, setIsLoadingStatus] = useState(true)
    const [isPredicting, setIsPredicting] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [prediction, setPrediction] = useState(null)
    const [form, setForm] = useState({ platform: '', post_type: '', reach: '', impressions: '' })

    useEffect(() => {
        let isCurrent = true

        getEngagementModelStatus()
            .then((status) => {
                if (!isCurrent) return
                setModelStatus(status)
                if (status.available_options?.platforms?.length === 1) {
                    setForm((current) => ({ ...current, platform: status.available_options.platforms[0] }))
                }
                if (status.available_options?.post_types?.length === 1) {
                    setForm((current) => ({ ...current, post_type: status.available_options.post_types[0] }))
                }
            })
            .catch((error) => {
                if (isCurrent) setErrorMessage(error.message)
            })
            .finally(() => {
                if (isCurrent) setIsLoadingStatus(false)
            })

        return () => {
            isCurrent = false
        }
    }, [])

    function updateForm(event) {
        setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
        setPrediction(null)
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setErrorMessage('')
        setPrediction(null)

        const reach = Number(form.reach)
        const impressions = Number(form.impressions)
        if (!form.platform || !form.post_type) {
            setErrorMessage('Choose a platform and post type from the uploaded dataset.')
            return
        }
        if (!Number.isInteger(reach) || reach <= 0 || !Number.isInteger(impressions) || impressions <= 0) {
            setErrorMessage('Reach and impressions must be positive whole numbers.')
            return
        }

        setIsPredicting(true)
        try {
            const result = await predictEngagement({
                platform: form.platform,
                post_type: form.post_type,
                reach,
                impressions,
            })
            setPrediction(result)
            setModelStatus(result.model)
        } catch (error) {
            setErrorMessage(error.message)
        } finally {
            setIsPredicting(false)
        }
    }

    const platformOptions = modelStatus?.available_options?.platforms ?? []
    const postTypeOptions = modelStatus?.available_options?.post_types ?? []
    const modelReady = modelStatus?.status === 'ready'

    return (
        <div className="space-y-5">
            <section>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Planning tool</p>
                <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">Engagement Prediction</h2>
                <p className="mt-1.5 text-sm text-slate-500">Estimate engagement from post details available before publishing.</p>
            </section>

            <div className="flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900" role="note">
                <Info aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
                <p>Experimental prototype: this model uses a small synthetic dataset. Estimates may be unreliable and are not guarantees of future performance.</p>
            </div>

            {isLoadingStatus && (
                <p aria-live="polite" className="text-xs text-slate-500" role="status">Checking model status…</p>
            )}

            {errorMessage && (
                <div className="flex gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                    <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
                    <p>{errorMessage}</p>
                </div>
            )}

            <section className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
                <form className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5" onSubmit={handleSubmit}>
                    <div className="mb-5 flex items-center gap-2">
                        <span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700">
                            <Sparkles aria-hidden="true" size={17} />
                        </span>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900">Post details</h3>
                            <p className="mt-0.5 text-[11px] text-slate-500">Enter expected reach and impressions.</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <label className="text-xs font-medium text-slate-600">
                            Platform
                            <select className={fieldClass} disabled={!modelReady || isPredicting} name="platform" onChange={updateForm} required value={form.platform}>
                                <option value="">Select platform</option>
                                {platformOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                            Post type
                            <select className={fieldClass} disabled={!modelReady || isPredicting} name="post_type" onChange={updateForm} required value={form.post_type}>
                                <option value="">Select post type</option>
                                {postTypeOptions.map((option) => <option key={option} value={option}>{option}</option>)}
                            </select>
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                            Expected reach
                            <input className={fieldClass} disabled={!modelReady || isPredicting} min="1" name="reach" onChange={updateForm} placeholder="e.g. 1200" required step="1" type="number" value={form.reach} />
                        </label>
                        <label className="text-xs font-medium text-slate-600">
                            Expected impressions
                            <input className={fieldClass} disabled={!modelReady || isPredicting} min="1" name="impressions" onChange={updateForm} placeholder="e.g. 1800" required step="1" type="number" value={form.impressions} />
                        </label>
                    </div>

                    {!isLoadingStatus && !modelReady && (
                        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-600" role="status">
                            {modelStatus?.message || 'Upload a dataset with at least 20 usable posts to train the experimental model.'}
                        </div>
                    )}

                    <button className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={!modelReady || isPredicting || isLoadingStatus} type="submit">
                        <Brain aria-hidden="true" size={15} />
                        {isPredicting ? 'Estimating…' : 'Predict engagement'}
                    </button>
                </form>

                <section className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-4 flex items-center justify-between gap-3">
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900">Model information</h3>
                            <p className="mt-1 text-[11px] text-slate-500">Held-out evaluation from the latest dataset</p>
                        </div>
                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${modelReady ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                            {isLoadingStatus ? 'Loading' : modelReady ? 'Ready' : 'Not ready'}
                        </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                        <MetricValue label="Selected model" value={modelStatus?.model_name || '—'} />
                        <MetricValue label="Training records" value={modelStatus ? Number(modelStatus.training_records).toLocaleString() : '—'} />
                        <MetricValue label="Test records" value={modelStatus ? Number(modelStatus.test_records).toLocaleString() : '—'} />
                        <MetricValue label="MAE" value={modelStatus?.evaluation?.mae ?? '—'} />
                        <MetricValue label="RMSE" value={modelStatus?.evaluation?.rmse ?? '—'} />
                        <MetricValue label="R²" value={modelStatus?.evaluation?.r2 ?? 'Not meaningful'} />
                    </div>
                    {modelStatus?.candidate_results && Object.keys(modelStatus.candidate_results).length > 0 && (
                        <div className="mt-4 border-t border-slate-100 pt-4">
                            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Holdout comparison</p>
                            <div className="space-y-1.5">
                                {Object.entries(modelStatus.candidate_results).map(([name, metrics]) => (
                                    <div className="flex items-center justify-between gap-3 text-[11px]" key={name}>
                                        <span className="text-slate-600">{name}</span>
                                        <span className="tabular-nums text-slate-500">MAE {metrics.mae} · RMSE {metrics.rmse}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </section>
            </section>

            {prediction && (
                <section aria-label="Prediction result" className="rounded-lg border border-violet-200 bg-white p-5 shadow-sm sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Estimated result</p>
                            <h3 className="mt-1.5 text-2xl font-bold text-slate-900">{Number(prediction.predicted_engagement).toLocaleString()} engagements</h3>
                            <p className="mt-1 text-sm text-slate-500">Estimated engagement rate: {Number(prediction.estimated_engagement_rate).toFixed(2)}%</p>
                        </div>
                        <span className="rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700">Estimate only</span>
                    </div>
                    <p className="mt-4 text-xs leading-relaxed text-slate-500">{prediction.model?.limitation_notice}</p>
                </section>
            )}
        </div>
    )
}

export default EngagementPredictionPage
