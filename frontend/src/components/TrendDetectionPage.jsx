import { useEffect, useState } from 'react'
import { Hash, Lightbulb, MessageSquareText, Sparkles, Tags } from 'lucide-react'
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { getLatestAnalytics } from '../api/client.js'

function SummaryCard({ label, value, icon: Icon, tone }) {
    return (
        <article className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[13px] font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-[26px] font-bold leading-none text-slate-900 sm:text-[28px]">{Number(value ?? 0).toLocaleString()}</p>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
                </span>
            </div>
        </article>
    )
}

function SectionPanel({ title, subtitle, children, className = '' }) {
    return (
        <section className={`min-w-0 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
            <div className="mb-4">
                <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                {subtitle && <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>}
            </div>
            {children}
        </section>
    )
}

function EmptySection({ children }) {
    return <p className="grid min-h-28 place-items-center px-4 text-center text-xs text-slate-500">{children}</p>
}

function TrendDetectionPage() {
    const [analytics, setAnalytics] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [errorMessage, setErrorMessage] = useState('')

    useEffect(() => {
        let isCurrent = true

        getLatestAnalytics()
            .then((result) => {
                if (isCurrent) setAnalytics(result)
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

    const trends = analytics?.trend_analysis
    const hashtags = trends?.trending_hashtags ?? []
    const keywords = trends?.popular_keywords ?? []
    const topics = trends?.topics ?? []
    const platformTrends = trends?.platform_trends ?? []
    const chartData = hashtags.slice(0, 10)

    return (
        <div className="space-y-5">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Audience signals</p>
                    <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">Trend Detection</h2>
                    <p className="mt-1.5 text-sm text-slate-500">Explore hashtags, caption keywords, and simple topic patterns in your latest dataset.</p>
                </div>
                <Link className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50" to="/">
                    <MessageSquareText aria-hidden="true" size={15} /> Manage dataset
                </Link>
            </section>

            {isLoading && <p aria-live="polite" className="text-xs text-slate-500" role="status">Loading trend analysis…</p>}
            {errorMessage && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{errorMessage}</div>}

            {!isLoading && !errorMessage && !analytics && (
                <section className="rounded-lg border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                    <h3 className="text-sm font-semibold text-slate-800">No dataset uploaded</h3>
                    <p className="mt-1 text-xs text-slate-500">Upload a CSV or Excel file from the Dashboard to detect trends.</p>
                    <Link className="mt-4 inline-flex rounded-md bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700" to="/">Go to Dashboard</Link>
                </section>
            )}

            {analytics && trends?.status === 'unavailable' && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                    {trends.message || 'This dataset has no hashtags or caption fields for trend analysis.'}
                </div>
            )}

            {analytics && trends?.status === 'empty' && (
                <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600" role="status">
                    The uploaded dataset contains no posts to analyze.
                </div>
            )}

            {analytics && trends && (
                <>
                    {trends.hashtags_source?.length > 0 && (
                        <p className="text-[10px] text-slate-500">
                            Hashtag sources: {trends.hashtags_source.join(' and ')}. Hashtags are normalized to lowercase and counted once per post.
                        </p>
                    )}

                    <section aria-label="Trend summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        <SummaryCard icon={MessageSquareText} label="Posts analyzed" tone="bg-violet-50 text-violet-700" value={trends.posts_analyzed} />
                        <SummaryCard icon={Hash} label="Unique hashtags" tone="bg-blue-50 text-blue-700" value={hashtags.length} />
                        <SummaryCard icon={Tags} label="Popular keywords" tone="bg-emerald-50 text-emerald-700" value={keywords.length} />
                        <SummaryCard icon={Sparkles} label="Matched topic groups" tone="bg-amber-50 text-amber-700" value={topics.length} />
                    </section>

                    {trends.insights?.length > 0 && (
                        <section aria-label="Trend insights" className="rounded-lg border border-violet-100 bg-violet-50/60 p-4 sm:p-5">
                            <div className="mb-3 flex items-center gap-2 text-violet-800">
                                <Lightbulb aria-hidden="true" size={16} />
                                <h3 className="text-xs font-semibold">Dataset insights</h3>
                            </div>
                            <ul className="grid grid-cols-1 gap-2 text-xs text-slate-700 sm:grid-cols-2">
                                {trends.insights.map((insight) => <li className="leading-relaxed" key={insight}>{insight}</li>)}
                            </ul>
                        </section>
                    )}

                    <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <SectionPanel subtitle="Posts containing each tag, ranked by frequency" title="Trending hashtags">
                            {chartData.length === 0 ? (
                                <EmptySection>No hashtags were found in the hashtags column or captions.</EmptySection>
                            ) : (
                                <div className="h-[290px] w-full">
                                    <ResponsiveContainer height="100%" minWidth={0} width="100%">
                                        <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 8 }}>
                                            <CartesianGrid stroke="#edf0f5" strokeDasharray="3 5" horizontal={false} />
                                            <XAxis allowDecimals={false} axisLine={false} tick={{ fill: '#8b94a5', fontSize: 10 }} tickLine={false} type="number" />
                                            <YAxis axisLine={false} dataKey="hashtag" tick={{ fill: '#64748b', fontSize: 10 }} tickLine={false} type="category" width={90} />
                                            <Tooltip formatter={(value) => [`${value} posts`, 'Frequency']} />
                                            <Bar dataKey="post_count" fill="#6558d9" name="Post frequency" radius={[0, 4, 4, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </SectionPanel>

                        <SectionPanel subtitle="Engagement calculated from likes, comments, and shares" title="Hashtag performance">
                            {hashtags.length === 0 ? (
                                <EmptySection>Hashtag performance will appear when hashtags are found.</EmptySection>
                            ) : (
                                <div className="max-h-[290px] overflow-auto">
                                    <table className="w-full min-w-[560px] border-collapse text-left">
                                        <thead className="sticky top-0 bg-slate-50/95">
                                            <tr className="border-y border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                <th className="px-3 py-3">Hashtag</th>
                                                <th className="px-3 py-3 text-right">Posts</th>
                                                <th className="px-3 py-3 text-right">Total engagement</th>
                                                <th className="px-3 py-3 text-right">Avg. engagement</th>
                                                <th className="px-3 py-3 text-right">Avg. rate</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {hashtags.map((item) => (
                                                <tr className="border-b border-slate-100 last:border-0" key={item.hashtag}>
                                                    <td className="px-3 py-3 text-xs font-semibold text-violet-700">#{item.hashtag}</td>
                                                    <td className="px-3 py-3 text-right text-xs tabular-nums text-slate-700">{item.post_count}</td>
                                                    <td className="px-3 py-3 text-right text-xs tabular-nums text-slate-700">{Number(item.total_engagement).toLocaleString()}</td>
                                                    <td className="px-3 py-3 text-right text-xs tabular-nums text-slate-700">{Number(item.average_engagement).toLocaleString()}</td>
                                                    <td className="px-3 py-3 text-right text-xs tabular-nums text-slate-700">{item.average_engagement_rate == null ? '—' : `${item.average_engagement_rate}%`}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </SectionPanel>
                    </section>

                    <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <SectionPanel subtitle="Counted once per caption; URLs, hashtags, punctuation, and stopwords are excluded" title="Popular caption keywords">
                            {keywords.length === 0 ? (
                                <EmptySection>No meaningful caption keywords were found.</EmptySection>
                            ) : (
                                <div className="max-h-[320px] overflow-auto">
                                    <table className="w-full text-left">
                                        <thead className="sticky top-0 bg-slate-50/95">
                                            <tr className="border-y border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                                <th className="px-3 py-3">Keyword</th>
                                                <th className="px-3 py-3 text-right">Mentions</th>
                                                <th className="px-3 py-3 text-right">Posts</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {keywords.map((item) => (
                                                <tr className="border-b border-slate-100 last:border-0" key={item.keyword}>
                                                    <td className="px-3 py-2.5 text-xs font-medium text-slate-800">{item.keyword}</td>
                                                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-700">{item.frequency}</td>
                                                    <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-700">{item.post_count}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                            <p className="mt-3 text-[10px] text-slate-400">Stopwords: {trends.stopwords_source || 'built-in fallback'}.</p>
                        </SectionPanel>

                        <SectionPanel subtitle={trends.topic_method} title="Topic analysis">
                            {topics.length === 0 ? (
                                <EmptySection>No rule-based topic groups matched the available captions.</EmptySection>
                            ) : (
                                <div className="space-y-2.5">
                                    {topics.map((topic) => (
                                        <div className="rounded-md border border-slate-100 bg-slate-50/60 px-3.5 py-3" key={topic.topic}>
                                            <div className="flex items-center justify-between gap-3">
                                                <h4 className="text-xs font-semibold text-slate-800">{topic.topic}</h4>
                                                <span className="text-[10px] font-medium text-slate-500">{topic.post_count} {topic.post_count === 1 ? 'post' : 'posts'}</span>
                                            </div>
                                            <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">Matched keywords: {topic.keywords.join(', ')}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </SectionPanel>
                    </section>

                    <SectionPanel subtitle="Popular hashtags for each platform in this dataset" title="Platform-wise trends">
                        {!trends.available_fields?.platform ? (
                            <EmptySection>This dataset has no platform column for comparison.</EmptySection>
                        ) : platformTrends.length === 0 ? (
                            <EmptySection>No hashtags are available to compare across platforms.</EmptySection>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                                {platformTrends.map((platform) => (
                                    <article className="rounded-lg border border-slate-100 bg-slate-50/60 p-3.5" key={platform.platform}>
                                        <div className="flex items-center justify-between gap-3">
                                            <h4 className="text-xs font-semibold text-slate-800">{platform.platform}</h4>
                                            <span className="text-[10px] text-slate-500">{platform.posts_with_hashtags} tagged posts</span>
                                        </div>
                                        {platform.hashtags.length > 0 ? (
                                            <ul className="mt-3 space-y-2">
                                                {platform.hashtags.slice(0, 5).map((tag) => (
                                                    <li className="flex items-center justify-between gap-3 text-[11px]" key={tag.hashtag}>
                                                        <span className="truncate text-violet-700">#{tag.hashtag}</span>
                                                        <span className="shrink-0 tabular-nums text-slate-500">{tag.post_count} posts</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : (
                                            <p className="mt-3 text-[11px] text-slate-500">No hashtags found for this platform.</p>
                                        )}
                                    </article>
                                ))}
                            </div>
                        )}
                    </SectionPanel>
                </>
            )}
        </div>
    )
}

export default TrendDetectionPage
