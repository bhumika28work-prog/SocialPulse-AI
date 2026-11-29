
import { useEffect, useState } from 'react'
import { CalendarDays, Eye, FileText, Heart, Percent } from 'lucide-react'
import { getLatestAnalytics, uploadDataset } from '../api/client.js'
import DatasetUpload from './DatasetUpload.jsx'
import DatasetHistory from './DatasetHistory.jsx'
import MetricCard from './MetricCard.jsx'
import RecentPostsTable from './RecentPostsTable.jsx'
import {
    ContentPerformanceChart,
    EngagementTrendsChart,
    PostTypeDistributionChart,
} from './AnalyticsCharts.jsx'

function formatCount(value) {
    return Number(value).toLocaleString()
}

function formatDate(date) {
    return date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    })
}

function getDateRangeLabel(dateRange) {
    if (dateRange === 'all') return 'All time'

    const days = Number(dateRange)

    if (!days) return 'Last 7 days'

    const endDate = new Date()
    const startDate = new Date()

    startDate.setDate(endDate.getDate() - days + 1)

    return `${formatDate(startDate)} – ${formatDate(endDate)}`
}

function toLocalDateString(date) {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    return `${year}-${month}-${day}`
}

function buildAnalyticsFilters(analytics, preferences) {
    const filters = {}
    const availableFields = analytics?.available_fields ?? {}

    if (
        preferences.defaultPlatform &&
        preferences.defaultPlatform !== 'All platforms' &&
        availableFields.platform
    ) {
        filters.platform = preferences.defaultPlatform
    }

    if (
        preferences.dateRange !== 'all' &&
        availableFields.posting_date
    ) {
        const days = Number(preferences.dateRange) || 7

        const endDate = new Date()
        const startDate = new Date()

        startDate.setDate(endDate.getDate() - days + 1)

        filters.start_date = toLocalDateString(startDate)
        filters.end_date = toLocalDateString(endDate)
    }

    return filters
}

function DashboardPage({ preferences }) {
    const [analytics, setAnalytics] = useState(null)
    const [datasetFilename, setDatasetFilename] = useState('')
    const [selectedDataset, setSelectedDataset] = useState(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isUploading, setIsUploading] = useState(false)
    const [errorMessage, setErrorMessage] = useState('')
    const [successMessage, setSuccessMessage] = useState('')
    const [historyRefreshKey, setHistoryRefreshKey] = useState(0)

    async function loadDashboardAnalytics(datasetId = selectedDataset?.dataset_id) {
        const datasetFilter = datasetId
            ? { dataset_id: datasetId }
            : {}

        const latestAnalytics = await getLatestAnalytics(datasetFilter)

        if (!latestAnalytics) {
            return null
        }

        const filters = buildAnalyticsFilters(latestAnalytics, preferences)
        const combinedFilters = { ...datasetFilter, ...filters }

        if (Object.keys(combinedFilters).length === 0) {
            return latestAnalytics
        }

        return getLatestAnalytics(combinedFilters)
    }

    useEffect(() => {
        let isCurrent = true

        setIsLoading(true)
        setErrorMessage('')

        loadDashboardAnalytics()
            .then((latestAnalytics) => {
                if (isCurrent) {
                    setAnalytics(latestAnalytics)
                }
            })
            .catch((error) => {
                if (isCurrent) {
                    setErrorMessage(error.message)
                }
            })
            .finally(() => {
                if (isCurrent) {
                    setIsLoading(false)
                }
            })

        return () => {
            isCurrent = false
        }
    }, [
        preferences.defaultPlatform,
        preferences.dateRange,
        selectedDataset?.dataset_id,
    ])

    function handleSelectDataset(dataset) {
        setSelectedDataset(dataset)
        setDatasetFilename(dataset.filename)
        setSuccessMessage(`${dataset.filename} selected. Loading its analytics...`)
        setErrorMessage('')
    }

    async function handleFileSelected(file) {
        setErrorMessage('')
        setSuccessMessage('')
        setIsUploading(true)

        try {
            const uploadResult = await uploadDataset(file)

            setSelectedDataset(null)
            setDatasetFilename(uploadResult.filename || file.name)
            setAnalytics(uploadResult.analytics)

            const latestAnalytics = await loadDashboardAnalytics(null)

            if (!latestAnalytics) {
                throw new Error(
                    'Upload succeeded, but the backend did not return the latest analytics.'
                )
            }

            setAnalytics(latestAnalytics)

            setHistoryRefreshKey((key) => key + 1)

            setSuccessMessage(
                `${uploadResult.filename || file.name} uploaded. Dashboard metrics are up to date.`
            )
        } catch (error) {
            setErrorMessage(error.message)
        } finally {
            setIsUploading(false)
        }
    }

    const metricSource = analytics
        ? `${selectedDataset ? 'Selected dataset' : 'Latest dataset'}${datasetFilename ? ` · ${datasetFilename}` : ''}`
        : isLoading
            ? 'Loading dataset…'
            : 'Upload a CSV or Excel dataset'

    const metrics = [
        {
            label: 'Total Posts',
            value: analytics ? formatCount(analytics.total_posts) : '—',
            detail: metricSource,
            icon: FileText,
            tone: 'bg-violet-50 text-violet-700',
        },
        {
            label: 'Total Engagement',
            value: analytics ? formatCount(analytics.total_engagement) : '—',
            detail: metricSource,
            icon: Heart,
            tone: 'bg-blue-50 text-blue-700',
        },
        {
            label: 'Average Engagement Rate',
            value: analytics
                ? `${Number(analytics.average_engagement_rate).toFixed(2)}%`
                : '—',
            detail: metricSource,
            icon: Percent,
            tone: 'bg-emerald-50 text-emerald-700',
        },
        {
            label: 'Total Reach',
            value: analytics ? formatCount(analytics.total_reach) : '—',
            detail: metricSource,
            icon: Eye,
            tone: 'bg-sky-50 text-sky-700',
        },
    ]

    const dateRangeLabel = getDateRangeLabel(preferences.dateRange)

    return (
        <div className="space-y-5">
            <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-violet-700">
                        {dateRangeLabel}
                    </p>
                    <h2 className="mt-1.5 text-[25px] font-bold leading-tight text-slate-900 sm:text-[28px]">
                        Good morning, Alex
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Here&apos;s what&apos;s happening across your social channels.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex min-h-10 w-fit items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 shadow-sm">
                        <CalendarDays aria-hidden="true" className="text-slate-400" size={15} />
                        {dateRangeLabel}
                    </div>

                    <DatasetUpload
                        disabled={isUploading}
                        onFileSelected={handleFileSelected}
                    />
                </div>
            </section>

            {errorMessage && (
                <div
                    className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
                    role="alert"
                >
                    {errorMessage}
                </div>
            )}

            {successMessage && (
                <div
                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                    role="status"
                >
                    {successMessage}
                </div>
            )}

            {isLoading && (
                <p aria-live="polite" className="text-xs text-slate-500" role="status">
                    Loading dataset analytics…
                </p>
            )}

            {!isLoading && !analytics && !errorMessage && (
                <div className="rounded-lg border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-600">
                    No dataset is available yet. Upload a CSV or Excel file to populate the dashboard metrics.
                </div>
            )}

            <section
                aria-label="Key performance indicators"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
                {metrics.map((metric) => (
                    <MetricCard key={metric.label} {...metric} />
                ))}
            </section>

            <section
                aria-label="Engagement and content charts"
                className="grid grid-cols-1 gap-4 xl:grid-cols-3"
            >
                <EngagementTrendsChart analytics={analytics} />
                <ContentPerformanceChart analytics={analytics} />
            </section>

            <section
                aria-label="Post mix and recent content"
                className="grid grid-cols-1 gap-4 xl:grid-cols-3"
            >
                <PostTypeDistributionChart analytics={analytics} />

                <RecentPostsTable
                    analyticsAvailable={Boolean(analytics)}
                    availableFields={analytics?.available_fields}
                    posts={analytics?.recent_posts ?? []}
                />
            </section>

            <DatasetHistory
                key={historyRefreshKey}
                onSelectDataset={handleSelectDataset}
                selectedDatasetId={selectedDataset?.dataset_id}
            />
        </div>
    )
}

export default DashboardPage


