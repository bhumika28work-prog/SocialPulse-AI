import { useEffect, useState } from 'react'
import {
    BarChart3,
    CalendarDays,
    Eye,
    FileText,
    Heart,
    MessageCircle,
    Percent,
    Send,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getLatestAnalytics } from '../api/client.js'
import MetricCard from './MetricCard.jsx'
import PostsDataTable from './PostsDataTable.jsx'
import {
    ContentPerformanceChart,
    EngagementTrendsChart,
    PlatformPerformanceChart,
    PostTypeDistributionChart,
} from './AnalyticsCharts.jsx'

const emptyFilterOptions = { platforms: [], post_types: [] }
const initialFilters = { platform: '', post_type: '', start_date: '', end_date: '' }
const controlClass = 'mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400'

function formatCount(value) {
    return Number(value ?? 0).toLocaleString()
}

function TopPerformingPosts({ posts = [] }) {
    return (
        <section className="min-w-0 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 xl:col-span-2">
            <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">Top-performing posts</h2>
                <p className="mt-1 text-[11px] text-slate-500">Ranked by total likes, comments, and shares</p>
            </div>
            {posts.length > 0 ? (
                <ol className="divide-y divide-slate-100">
                    {posts.slice(0, 5).map((post, index) => (
                        <li className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0" key={post.post_id || `${post.caption}-${index}`}>
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="grid size-7 shrink-0 place-items-center rounded-md bg-violet-50 text-[11px] font-bold text-violet-700">
                                    {index + 1}
                                </span>
                                <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-slate-800">{post.caption || post.post_id || 'Untitled post'}</p>
                                    <p className="mt-1 truncate text-[10px] text-slate-500">
                                        {[post.platform, post.post_type, post.posting_date].filter(Boolean).join(' · ') || 'Post details unavailable'}
                                    </p>
                                </div>
                            </div>
                            <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-800">
                                {formatCount(post.total_engagement)} engagement
                            </span>
                        </li>
                    ))}
                </ol>
            ) : (
                <div className="grid h-[190px] place-items-center px-5 text-center text-xs text-slate-500">
                    No posts match the selected filters.
                </div>
            )}
        </section>
    )
}

function SocialMediaAnalyticsPage() {
    const [filters, setFilters] = useState(initialFilters)
    const [filterOptions, setFilterOptions] = useState(emptyFilterOptions)
    const [analytics, setAnalytics] = useState(null)
    const [requestState, setRequestState] = useState({ key: '', error: '' })
    const requestKey = new URLSearchParams(filters).toString() || 'unfiltered'
    const isLoading = requestState.key !== requestKey
    const errorMessage = requestState.key === requestKey ? requestState.error : ''

    useEffect(() => {
        let isCurrent = true
        const currentRequestKey = new URLSearchParams(filters).toString() || 'unfiltered'

        getLatestAnalytics(filters)
            .then((result) => {
                if (!isCurrent) return
                setAnalytics(result)
                if (result?.filter_options) setFilterOptions(result.filter_options)
                setRequestState({ key: currentRequestKey, error: '' })
            })
            .catch((error) => {
                if (isCurrent) setRequestState({ key: currentRequestKey, error: error.message })
            })

        return () => {
            isCurrent = false
        }
    }, [filters])

    function changeFilter(name, value) {
        setFilters((current) => ({ ...current, [name]: value }))
    }

    const hasFilters = Object.values(filters).some(Boolean)
    const hasAnalytics = Boolean(analytics)
    const metricDetail = hasFilters ? 'Matching selected filters' : 'Latest uploaded dataset'
    const metrics = [
        { label: 'Total Posts', value: analytics ? formatCount(analytics.total_posts) : '—', detail: metricDetail, icon: FileText, tone: 'bg-violet-50 text-violet-700' },
        { label: 'Total Likes', value: analytics ? formatCount(analytics.total_likes) : '—', detail: metricDetail, icon: Heart, tone: 'bg-rose-50 text-rose-700' },
        { label: 'Total Comments', value: analytics ? formatCount(analytics.total_comments) : '—', detail: metricDetail, icon: MessageCircle, tone: 'bg-blue-50 text-blue-700' },
        { label: 'Total Shares', value: analytics ? formatCount(analytics.total_shares) : '—', detail: metricDetail, icon: Send, tone: 'bg-sky-50 text-sky-700' },
        { label: 'Total Engagement', value: analytics ? formatCount(analytics.total_engagement) : '—', detail: metricDetail, icon: BarChart3, tone: 'bg-indigo-50 text-indigo-700' },
        { label: 'Average Engagement Rate', value: analytics ? `${Number(analytics.average_engagement_rate).toFixed(2)}%` : '—', detail: metricDetail, icon: Percent, tone: 'bg-emerald-50 text-emerald-700' },
        { label: 'Total Reach', value: analytics ? formatCount(analytics.total_reach) : '—', detail: metricDetail, icon: Eye, tone: 'bg-cyan-50 text-cyan-700' },
        { label: 'Total Impressions', value: analytics ? formatCount(analytics.total_impressions) : '—', detail: metricDetail, icon: Eye, tone: 'bg-amber-50 text-amber-700' },
    ]

    return (
        <div className="space-y-5">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">Performance workspace</p>
                    <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">Social Media Analytics</h2>
                    <p className="mt-1.5 text-sm text-slate-500">Explore performance from the latest uploaded dataset.</p>
                </div>
                <Link className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50" to="/">
                    <FileText aria-hidden="true" size={15} /> Manage dataset
                </Link>
            </section>

            <section aria-label="Analytics filters" className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <CalendarDays aria-hidden="true" className="text-violet-600" size={16} />
                        <h3 className="text-xs font-semibold text-slate-800">Filter analytics</h3>
                    </div>
                    {hasFilters && (
                        <button className="text-xs font-semibold text-violet-700 hover:text-violet-900" onClick={() => setFilters(initialFilters)} type="button">
                            Clear filters
                        </button>
                    )}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    <label className="text-[11px] font-medium text-slate-600">
                        Platform
                        <select
                            aria-label="Filter by platform"
                            className={controlClass}
                            disabled={!analytics?.available_fields?.platform}
                            onChange={(event) => changeFilter('platform', event.target.value)}
                            value={filters.platform}
                        >
                            <option value="">All platforms</option>
                            {filterOptions.platforms.map((platform) => <option key={platform} value={platform}>{platform}</option>)}
                        </select>
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                        Post type
                        <select
                            aria-label="Filter by post type"
                            className={controlClass}
                            disabled={!analytics?.available_fields?.post_type}
                            onChange={(event) => changeFilter('post_type', event.target.value)}
                            value={filters.post_type}
                        >
                            <option value="">All post types</option>
                            {filterOptions.post_types.map((postType) => <option key={postType} value={postType}>{postType}</option>)}
                        </select>
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                        From date
                        <input
                            aria-label="Filter from date"
                            className={controlClass}
                            disabled={!analytics?.available_fields?.posting_date}
                            max={filters.end_date || undefined}
                            onChange={(event) => changeFilter('start_date', event.target.value)}
                            type="date"
                            value={filters.start_date}
                        />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600">
                        To date
                        <input
                            aria-label="Filter to date"
                            className={controlClass}
                            disabled={!analytics?.available_fields?.posting_date}
                            min={filters.start_date || undefined}
                            onChange={(event) => changeFilter('end_date', event.target.value)}
                            type="date"
                            value={filters.end_date}
                        />
                    </label>
                </div>
                {analytics && (!analytics.available_fields?.platform || !analytics.available_fields?.post_type || !analytics.available_fields?.posting_date) && (
                    <p className="mt-3 text-[10px] text-slate-500">
                        Disabled filters need a platform, post type, or valid posting_date column in the uploaded dataset.
                    </p>
                )}
            </section>

            {isLoading && (
                <p aria-live="polite" className="text-xs text-slate-500" role="status">
                    Updating analytics…
                </p>
            )}
            {errorMessage && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">
                    {errorMessage}
                </div>
            )}

            {!isLoading && !errorMessage && !hasAnalytics && (
                <section className="rounded-lg border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
                    <h3 className="text-sm font-semibold text-slate-800">No dataset uploaded</h3>
                    <p className="mt-1 text-xs text-slate-500">Upload a CSV or Excel file from the Dashboard to explore its analytics.</p>
                    <Link className="mt-4 inline-flex rounded-md bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-700" to="/">
                        Go to Dashboard
                    </Link>
                </section>
            )}

            {analytics && (
                <>
                    {analytics.total_posts === 0 && (
                        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
                            No posts match the selected filters.
                        </p>
                    )}

                    <section aria-label="Performance overview" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
                    </section>

                    <section aria-label="Engagement analysis" className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                        <EngagementTrendsChart analytics={analytics} />
                        <PlatformPerformanceChart analytics={analytics} />
                    </section>

                    <section aria-label="Content analysis" className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                        <ContentPerformanceChart analytics={analytics} />
                        <PostTypeDistributionChart analytics={analytics} />
                    </section>

                    <TopPerformingPosts posts={analytics.top_posts ?? []} />
                    <PostsDataTable isLoading={isLoading} posts={analytics.posts ?? []} />
                </>
            )}
        </div>
    )
}

export default SocialMediaAnalyticsPage
