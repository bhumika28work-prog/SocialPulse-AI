import { useEffect, useState } from 'react'
import { AlertCircle, Frown, Meh, MessageSquareText, Smile } from 'lucide-react'
import {
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts'
import { Link } from 'react-router-dom'
import { getLatestAnalytics } from '../api/client.js'

const sentimentColors = {
    Positive: '#10b981',
    Negative: '#f43f5e',
    Neutral: '#94a3b8',
}

function SentimentMetric({ label, count, percentage, icon: Icon, tone }) {
    return (
        <article className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[13px] font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-[26px] font-bold leading-none text-slate-900 sm:text-[28px]">
                        {Number(count ?? 0).toLocaleString()}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-500">{Number(percentage ?? 0).toFixed(2)}% of analyzed comments</p>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
                </span>
            </div>
        </article>
    )
}

function SentimentAnalysisPage() {
    const [analytics, setAnalytics] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [errorMessage, setErrorMessage] = useState('')

    useEffect(() => {
        let isCurrent = true

        getLatestAnalytics()
            .then((latestAnalytics) => {
                if (isCurrent) setAnalytics(latestAnalytics)
            })
            .catch((error) => {
                if (isCurrent) setErrorMessage(error.message)
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false)
            })

        return () => {
            isCurrent = false
        }
    }, [])

    const sentiment = analytics?.sentiment
    const distribution = sentiment
        ? [
            { name: 'Positive', value: sentiment.positive_count, percentage: sentiment.positive_percentage },
            { name: 'Negative', value: sentiment.negative_count, percentage: sentiment.negative_percentage },
            { name: 'Neutral', value: sentiment.neutral_count, percentage: sentiment.neutral_percentage },
        ].filter((item) => item.value > 0)
        : []

    return (
        <div className="space-y-5">
            <section>
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Audience insights</p>
                <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">Sentiment Analysis</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                    VADER sentiment from the audience comments in your latest uploaded dataset.
                </p>
            </section>

            {isLoading && (
                <p aria-live="polite" className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500" role="status">
                    Loading sentiment results…
                </p>
            )}

            {errorMessage && (
                <div className="flex gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                    <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
                    <p>{errorMessage}</p>
                </div>
            )}

            {!isLoading && !errorMessage && !analytics && (
                <section className="rounded-lg border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                    <MessageSquareText aria-hidden="true" className="mx-auto text-slate-400" size={26} />
                    <h3 className="mt-3 text-sm font-semibold text-slate-800">No dataset uploaded</h3>
                    <p className="mt-1 text-xs text-slate-500">Upload a CSV or Excel file from the Dashboard to analyze audience comments.</p>
                    <Link className="mt-4 inline-flex rounded-md bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700" to="/">
                        Go to Dashboard
                    </Link>
                </section>
            )}

            {!isLoading && !errorMessage && analytics && sentiment?.status === 'unavailable' && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                    {sentiment.message || 'This dataset does not contain an audience_comments column.'}
                </div>
            )}

            {!isLoading && !errorMessage && analytics && sentiment?.status === 'error' && (
                <div className="flex gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                    <AlertCircle aria-hidden="true" className="mt-0.5 shrink-0" size={17} />
                    <p>{sentiment.message || 'Sentiment analysis could not be completed.'}</p>
                </div>
            )}

            {!isLoading && !errorMessage && sentiment?.status === 'available' && (
                <>
                    <section aria-label="Sentiment totals" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <article className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                            <div className="flex items-start justify-between gap-3">
                                <div>
                                    <p className="text-[13px] font-medium text-slate-500">Total analyzed comments</p>
                                    <p className="mt-2 text-[26px] font-bold leading-none text-slate-900 sm:text-[28px]">
                                        {Number(sentiment.total_analyzed_comments).toLocaleString()}
                                    </p>
                                    <p className="mt-2 text-[11px] text-slate-500">From the latest dataset</p>
                                </div>
                                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
                                    <MessageSquareText aria-hidden="true" size={19} strokeWidth={1.9} />
                                </span>
                            </div>
                        </article>
                        <SentimentMetric icon={Smile} label="Positive" count={sentiment.positive_count} percentage={sentiment.positive_percentage} tone="bg-emerald-50 text-emerald-700" />
                        <SentimentMetric icon={Frown} label="Negative" count={sentiment.negative_count} percentage={sentiment.negative_percentage} tone="bg-rose-50 text-rose-700" />
                        <SentimentMetric icon={Meh} label="Neutral" count={sentiment.neutral_count} percentage={sentiment.neutral_percentage} tone="bg-slate-100 text-slate-600" />
                    </section>

                    {sentiment.total_analyzed_comments === 0 && (
                        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600" role="status">
                            {sentiment.message || 'No non-empty audience comments were found in this dataset.'}
                            {sentiment.empty_comments_skipped > 0 && ` ${sentiment.empty_comments_skipped} empty comments were skipped.`}
                        </div>
                    )}

                    <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                        <article className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                            <div>
                                <h3 className="text-sm font-semibold text-slate-900">Sentiment distribution</h3>
                                <p className="mt-1 text-[11px] text-slate-500">Share of analyzed comments by sentiment</p>
                            </div>
                            {distribution.length === 0 ? (
                                <div className="grid h-[250px] place-items-center px-5 text-center text-xs text-slate-500">
                                    Sentiment distribution will appear when the dataset contains non-empty comments.
                                </div>
                            ) : (
                                <>
                                    <div className="relative h-[250px] w-full">
                                        <ResponsiveContainer height="100%" minWidth={0} width="100%">
                                            <PieChart>
                                                <Pie data={distribution} dataKey="value" innerRadius={66} nameKey="name" outerRadius={96} paddingAngle={3} stroke="none">
                                                    {distribution.map((item) => <Cell fill={sentimentColors[item.name]} key={item.name} />)}
                                                </Pie>
                                                <Tooltip formatter={(value, name, item) => [`${value} (${item.payload.percentage}%)`, name]} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                                            <div>
                                                <p className="text-[25px] font-bold leading-none text-slate-900">{sentiment.total_analyzed_comments}</p>
                                                <p className="mt-1 text-[10px] text-slate-500">Comments</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {distribution.map((item) => (
                                            <div className="text-center" key={item.name}>
                                                <span className="mx-auto mb-1 block size-2 rounded-full" style={{ backgroundColor: sentimentColors[item.name] }} />
                                                <p className="text-[10px] text-slate-500">{item.name}</p>
                                                <p className="mt-0.5 text-xs font-semibold text-slate-800">{item.percentage}%</p>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            )}
                        </article>

                        <section className="overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-sm xl:col-span-2">
                            <div className="px-4 py-4 sm:px-5">
                                <h3 className="text-sm font-semibold text-slate-900">Analyzed comments</h3>
                                <p className="mt-1 text-[11px] text-slate-500">VADER label and compound score for each non-empty comment</p>
                            </div>
                            <div className="max-h-[390px] overflow-auto">
                                <table className="w-full min-w-[560px] border-collapse text-left">
                                    <thead className="sticky top-0 bg-slate-50/95">
                                        <tr className="border-y border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                            <th className="px-4 py-3 sm:px-5">Comment</th>
                                            <th className="px-3 py-3">Sentiment</th>
                                            <th className="px-4 py-3 text-right sm:px-5">Compound</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sentiment.comments.length > 0 ? sentiment.comments.map((comment) => (
                                            <tr className="border-b border-slate-100 last:border-0" key={comment.row_number}>
                                                <td className="max-w-[420px] px-4 py-3 text-xs leading-relaxed text-slate-700 sm:px-5">
                                                    <p className="line-clamp-3">{comment.comment}</p>
                                                </td>
                                                <td className="whitespace-nowrap px-3 py-3">
                                                    <span className="rounded-full px-2 py-1 text-[10px] font-semibold" style={{ backgroundColor: `${sentimentColors[comment.sentiment]}18`, color: sentimentColors[comment.sentiment] }}>
                                                        {comment.sentiment}
                                                    </span>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium tabular-nums text-slate-700 sm:px-5">
                                                    {Number(comment.compound_score).toFixed(4)}
                                                </td>
                                            </tr>
                                        )) : (
                                            <tr>
                                                <td className="px-4 py-10 text-center text-xs text-slate-500 sm:px-5" colSpan={3}>
                                                    No non-empty comments are available to display.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </section>
                </>
            )}
        </div>
    )
}

export default SentimentAnalysisPage
