import { useEffect, useState } from 'react'
import { Check, Copy, Sparkles, WandSparkles } from 'lucide-react'
import { generateContentStudioResult, getContentStudioStatus } from '../api/client.js'

const features = [
    { id: 'captions', label: 'Caption generator', description: 'Create three caption options' },
    { id: 'hashtags', label: 'Hashtag generator', description: 'Find relevant hashtags' },
    { id: 'ideas', label: 'Content ideas', description: 'Explore five post concepts' },
    { id: 'improve', label: 'Caption improver', description: 'Refine an existing caption' },
]

const platforms = ['Instagram', 'TikTok', 'Facebook', 'LinkedIn', 'X']
const postTypes = ['Reel', 'Image', 'Carousel', 'Story', 'Video', 'Text post']
const tones = ['Friendly', 'Professional', 'Playful', 'Inspirational', 'Witty', 'Informative']
const inputClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50'
const textAreaClass = 'mt-1.5 min-h-28 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs leading-relaxed text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:bg-slate-50'

function ResultCard({ title, text, copyValue, copied, onCopy }) {
    return (
        <article className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5">
            <div className="min-w-0">
                <h4 className="text-[11px] font-semibold text-slate-500">{title}</h4>
                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">{text}</p>
            </div>
            <button
                aria-label={copied ? 'Copied' : `Copy ${title.toLowerCase()}`}
                className="grid size-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-violet-700"
                onClick={() => onCopy(copyValue, title)}
                title={copied ? 'Copied' : 'Copy'}
                type="button"
            >
                {copied ? <Check aria-hidden="true" size={15} /> : <Copy aria-hidden="true" size={15} />}
            </button>
        </article>
    )
}

function ContentStudioPage() {
    const [activeFeature, setActiveFeature] = useState('captions')
    const [status, setStatus] = useState(null)
    const [isLoadingStatus, setIsLoadingStatus] = useState(true)
    const [isGenerating, setIsGenerating] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [result, setResult] = useState(null)
    const [copiedTitle, setCopiedTitle] = useState('')
    const [form, setForm] = useState({
        topic: '',
        platform: '',
        post_type: '',
        tone: '',
        caption: '',
        target_audience: '',
    })

    useEffect(() => {
        let isCurrent = true

        getContentStudioStatus()
            .then((contentStudioStatus) => {
                if (isCurrent) setStatus(contentStudioStatus)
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
    }

    function selectFeature(feature) {
        setActiveFeature(feature)
        setResult(null)
        setErrorMessage('')
        setCopiedTitle('')
    }

    async function handleSubmit(event) {
        event.preventDefault()
        setErrorMessage('')
        setResult(null)
        setCopiedTitle('')
        setIsGenerating(true)

        const requestBody = {
            captions: { topic: form.topic, platform: form.platform, post_type: form.post_type, tone: form.tone },
            hashtags: { topic: form.topic, platform: form.platform, caption: form.caption || null },
            ideas: { topic: form.topic, platform: form.platform, target_audience: form.target_audience },
            improve: { caption: form.caption, platform: form.platform, tone: form.tone },
        }[activeFeature]

        try {
            const generated = await generateContentStudioResult(activeFeature, requestBody)
            setResult(generated)
        } catch (error) {
            setErrorMessage(error.message)
        } finally {
            setIsGenerating(false)
        }
    }

    async function copyResult(value, title) {
        try {
            await navigator.clipboard.writeText(value)
            setCopiedTitle(title)
            window.setTimeout(() => setCopiedTitle(''), 1800)
        } catch {
            setErrorMessage('Clipboard access is unavailable in this browser.')
        }
    }

    const isConfigured = status?.configured === true

    return (
        <div className="space-y-5">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Creative workspace</p>
                    <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">AI Content Studio</h2>
                    <p className="mt-1.5 text-sm text-slate-500">Create platform-aware content with Gemini.</p>
                </div>
                <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold ${isConfigured ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>
                    <span className={`size-1.5 rounded-full ${isConfigured ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                    {isLoadingStatus ? 'Checking Gemini' : isConfigured ? `${status.model} ready` : 'Gemini not configured'}
                </span>
            </section>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[250px_minmax(0,1fr)]">
                <nav aria-label="Content Studio tools" className="flex gap-2 overflow-x-auto rounded-lg border border-slate-200/80 bg-white p-2 shadow-sm xl:flex-col xl:gap-1 xl:self-start">
                    {features.map((feature) => (
                        <button
                            aria-current={activeFeature === feature.id ? 'page' : undefined}
                            className={`min-w-[155px] rounded-md px-3 py-2.5 text-left transition-colors xl:min-w-0 ${activeFeature === feature.id ? 'bg-violet-50 text-violet-800' : 'text-slate-600 hover:bg-slate-50'}`}
                            key={feature.id}
                            onClick={() => selectFeature(feature.id)}
                            type="button"
                        >
                            <span className="block text-xs font-semibold">{feature.label}</span>
                            <span className="mt-1 block text-[10px] text-slate-500">{feature.description}</span>
                        </button>
                    ))}
                </nav>

                <section className="min-w-0 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-5 flex items-center gap-2">
                        <span className="grid size-9 place-items-center rounded-lg bg-violet-50 text-violet-700">
                            <WandSparkles aria-hidden="true" size={17} />
                        </span>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-900">{features.find((item) => item.id === activeFeature)?.label}</h3>
                            <p className="mt-0.5 text-[11px] text-slate-500">Your inputs are sent to the backend Gemini service for generation.</p>
                        </div>
                    </div>

                    {!isLoadingStatus && !isConfigured && (
                        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900" role="status">
                            {status?.message || 'Set GEMINI_API_KEY in backend/.env and restart the backend to use content generation.'}
                        </div>
                    )}
                    {errorMessage && <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800" role="alert">{errorMessage}</div>}

                    <form className="space-y-4" onSubmit={handleSubmit}>
                        {activeFeature !== 'improve' && (
                            <label className="block text-xs font-medium text-slate-600">
                                Topic
                                <input className={inputClass} disabled={isLoadingStatus || isGenerating || !isConfigured} maxLength={500} minLength={1} name="topic" onChange={updateForm} placeholder="What is this post about?" required value={form.topic} />
                            </label>
                        )}

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <label className="text-xs font-medium text-slate-600">
                                Platform
                                <select className={inputClass} disabled={isLoadingStatus || isGenerating || !isConfigured} name="platform" onChange={updateForm} required value={form.platform}>
                                    <option value="">Choose a platform</option>
                                    {platforms.map((platform) => <option key={platform} value={platform}>{platform}</option>)}
                                </select>
                            </label>

                            {(activeFeature === 'captions' || activeFeature === 'improve') && (
                                <label className="text-xs font-medium text-slate-600">
                                    Tone
                                    <select className={inputClass} disabled={isLoadingStatus || isGenerating || !isConfigured} name="tone" onChange={updateForm} required value={form.tone}>
                                        <option value="">Choose a tone</option>
                                        {tones.map((tone) => <option key={tone} value={tone}>{tone}</option>)}
                                    </select>
                                </label>
                            )}

                            {activeFeature === 'captions' && (
                                <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                                    Post type
                                    <select className={inputClass} disabled={isLoadingStatus || isGenerating || !isConfigured} name="post_type" onChange={updateForm} required value={form.post_type}>
                                        <option value="">Choose a post type</option>
                                        {postTypes.map((postType) => <option key={postType} value={postType}>{postType}</option>)}
                                    </select>
                                </label>
                            )}

                            {activeFeature === 'ideas' && (
                                <label className="text-xs font-medium text-slate-600 sm:col-span-2">
                                    Target audience
                                    <input className={inputClass} disabled={isLoadingStatus || isGenerating || !isConfigured} maxLength={300} minLength={1} name="target_audience" onChange={updateForm} placeholder="Who should this content reach?" required value={form.target_audience} />
                                </label>
                            )}
                        </div>

                        {(activeFeature === 'hashtags' || activeFeature === 'improve') && (
                            <label className="block text-xs font-medium text-slate-600">
                                {activeFeature === 'hashtags' ? 'Existing caption (optional)' : 'Caption to improve'}
                                <textarea className={textAreaClass} disabled={isLoadingStatus || isGenerating || !isConfigured} maxLength={2000} minLength={activeFeature === 'improve' ? 1 : undefined} name="caption" onChange={updateForm} placeholder={activeFeature === 'hashtags' ? 'Add context for more relevant hashtags…' : 'Paste the caption you want to improve…'} required={activeFeature === 'improve'} value={form.caption} />
                            </label>
                        )}

                        <button className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50" disabled={isLoadingStatus || isGenerating || !isConfigured} type="submit">
                            <Sparkles aria-hidden="true" size={15} />
                            {isGenerating ? 'Generating…' : 'Generate'}
                        </button>
                    </form>

                    <div aria-live="polite" className="mt-6 border-t border-slate-100 pt-5">
                        {!result && !isGenerating && (
                            <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-xs text-slate-500">
                                Generated content will appear here. Review it before publishing.
                            </p>
                        )}
                        {isGenerating && <p className="py-8 text-center text-xs text-slate-500" role="status">Contacting Gemini…</p>}

                        {result?.captions && (
                            <div className="space-y-2.5">
                                {result.captions.map((caption, index) => (
                                    <ResultCard key={`${index}-${caption}`} title={`Caption ${index + 1}`} text={caption} copyValue={caption} copied={copiedTitle === `Caption ${index + 1}`} onCopy={copyResult} />
                                ))}
                            </div>
                        )}
                        {result?.hashtags && (
                            <ResultCard title="Suggested hashtags" text={result.hashtags.join('  ')} copyValue={result.hashtags.join(' ')} copied={copiedTitle === 'Suggested hashtags'} onCopy={copyResult} />
                        )}
                        {result?.ideas && (
                            <div className="space-y-2.5">
                                {result.ideas.map((idea, index) => (
                                    <ResultCard key={`${index}-${idea.title}`} title={`Idea ${index + 1}: ${idea.title}`} text={idea.description} copyValue={`${idea.title}\n${idea.description}`} copied={copiedTitle === `Idea ${index + 1}: ${idea.title}`} onCopy={copyResult} />
                                ))}
                            </div>
                        )}
                        {result?.caption && (
                            <ResultCard title="Improved caption" text={result.caption} copyValue={result.caption} copied={copiedTitle === 'Improved caption'} onCopy={copyResult} />
                        )}
                    </div>
                </section>
            </div>
        </div>
    )
}

export default ContentStudioPage
