import {
    Bar,
    CartesianGrid,
    Cell,
    ComposedChart,
    Legend,
    Line,
    LineChart,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from 'recharts'

const tooltipStyle = {
    border: '1px solid #e8eaf0',
    borderRadius: '8px',
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
    fontSize: '12px',
}

function ChartPanel({ title, subtitle, children, className = '' }) {
    return (
        <section className={`min-w-0 rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
            <div className="mb-4">
                <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                <p className="mt-1 text-[11px] text-slate-500">{subtitle}</p>
            </div>
            {children}
        </section>
    )
}

function ChartEmptyState({ message, height = 'h-[268px]' }) {
    return (
        <div className={`${height} grid place-items-center rounded-md bg-slate-50/70 px-5 text-center`}>
            <p className="max-w-xs text-xs leading-relaxed text-slate-500">{message}</p>
        </div>
    )
}

function EngagementTrendsChart({ analytics }) {
    const data = analytics?.engagement_trends ?? []
    let emptyMessage = 'Upload a dataset with a posting date column to see engagement trends.'

    if (analytics && !analytics.available_fields?.posting_date) {
        emptyMessage = 'This dataset has no posting date column. Add one to see trends over time.'
    } else if (analytics && data.length === 0) {
        emptyMessage = 'No valid posting dates were found in this dataset.'
    }

    return (
        <ChartPanel className="xl:col-span-2" subtitle="Likes, comments, shares, and total engagement by date" title="Engagement trends">
            {data.length === 0 ? (
                <ChartEmptyState message={emptyMessage} />
            ) : (
                <div className="h-[268px] w-full">
                    <ResponsiveContainer height="100%" minWidth={0} width="100%">
                        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                            <CartesianGrid stroke="#edf0f5" strokeDasharray="3 5" vertical={false} />
                            <XAxis axisLine={false} dataKey="date" tick={{ fill: '#8b94a5', fontSize: 10 }} tickLine={false} tickMargin={10} />
                            <YAxis
                                axisLine={false}
                                tick={{ fill: '#8b94a5', fontSize: 10 }}
                                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
                                tickLine={false}
                                tickMargin={8}
                                width={42}
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Legend iconSize={7} iconType="circle" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '12px' }} />
                            <Line dataKey="total_engagement" name="Total engagement" dot={false} stroke="#6558d9" strokeWidth={2.8} type="monotone" />
                            <Line dataKey="likes" dot={false} stroke="#4193ee" strokeWidth={1.8} type="monotone" />
                            <Line dataKey="comments" dot={false} stroke="#59c3b0" strokeWidth={1.8} type="monotone" />
                            <Line dataKey="shares" dot={false} stroke="#f3b84b" strokeWidth={1.8} type="monotone" />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            )}
        </ChartPanel>
    )
}

function ContentPerformanceChart({ analytics }) {
    const data = analytics?.content_performance ?? []
    let emptyMessage = 'Upload a dataset with post types to compare content performance.'

    if (analytics && !analytics.available_fields?.post_type) {
        emptyMessage = 'This dataset has no post type column. Add one to compare content formats.'
    } else if (analytics && data.length === 0) {
        emptyMessage = 'No post types with data were found in this dataset.'
    }

    return (
        <ChartPanel subtitle="Total engagement and average rate by post type" title="Content performance">
            {data.length === 0 ? (
                <ChartEmptyState message={emptyMessage} />
            ) : (
                <div className="h-[268px] w-full">
                    <ResponsiveContainer height="100%" minWidth={0} width="100%">
                        <ComposedChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -22 }}>
                            <CartesianGrid stroke="#edf0f5" strokeDasharray="3 5" vertical={false} />
                            <XAxis axisLine={false} dataKey="post_type" tick={{ fill: '#8b94a5', fontSize: 10 }} tickLine={false} tickMargin={9} />
                            <YAxis
                                axisLine={false}
                                tick={{ fill: '#8b94a5', fontSize: 10 }}
                                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
                                tickLine={false}
                                width={42}
                                yAxisId="engagement"
                            />
                            <YAxis
                                axisLine={false}
                                orientation="right"
                                tick={{ fill: '#8b94a5', fontSize: 10 }}
                                tickFormatter={(value) => `${value}%`}
                                tickLine={false}
                                width={38}
                                yAxisId="rate"
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Legend iconSize={7} iconType="circle" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '12px' }} />
                            <Bar dataKey="total_engagement" fill="#6558d9" name="Total engagement" radius={[4, 4, 0, 0]} yAxisId="engagement" />
                            <Line dataKey="average_engagement_rate" dot={{ r: 3 }} name="Average rate" stroke="#4193ee" strokeWidth={2} type="monotone" yAxisId="rate" />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}
        </ChartPanel>
    )
}

function PostTypeDistributionChart({ analytics }) {
    const data = analytics?.post_type_distribution ?? []
    const totalPosts = data.reduce((total, item) => total + item.post_count, 0)
    let emptyMessage = 'Upload a dataset with post types to see the content mix.'

    if (analytics && !analytics.available_fields?.post_type) {
        emptyMessage = 'This dataset has no post type column, so there is no distribution to show.'
    } else if (analytics && data.length === 0) {
        emptyMessage = 'No post type distribution is available for this dataset.'
    }

    return (
        <ChartPanel subtitle="Share of posts by content type" title="Post type distribution">
            {data.length === 0 ? (
                <ChartEmptyState height="h-[204px]" message={emptyMessage} />
            ) : (
                <>
                    <div className="relative h-[204px] w-full">
                        <ResponsiveContainer height="100%" minWidth={0} width="100%">
                            <PieChart>
                                <Pie data={data} dataKey="post_count" innerRadius={58} nameKey="post_type" outerRadius={82} paddingAngle={3} stroke="none">
                                    {data.map((item, index) => (
                                        <Cell fill={['#6558d9', '#4193ee', '#59c3b0', '#f3b84b'][index % 4]} key={item.post_type} />
                                    ))}
                                </Pie>
                                <Tooltip contentStyle={tooltipStyle} formatter={(value, _name, item) => [`${item.payload.percentage}% (${value} posts)`, item.payload.post_type]} />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                            <div>
                                <p className="text-[24px] font-bold leading-none text-slate-900">{totalPosts.toLocaleString()}</p>
                                <p className="mt-1 text-[10px] font-medium text-slate-500">Total posts</p>
                            </div>
                        </div>
                    </div>
                    <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2.5">
                        {data.map((item, index) => (
                            <div className="flex min-w-0 items-center justify-between gap-2" key={item.post_type}>
                                <span className="flex min-w-0 items-center gap-2 text-[11px] text-slate-600">
                                    <span className="size-2 shrink-0 rounded-sm" style={{ backgroundColor: ['#6558d9', '#4193ee', '#59c3b0', '#f3b84b'][index % 4] }} />
                                    <span className="truncate">{item.post_type}</span>
                                </span>
                                <span className="text-[11px] font-semibold text-slate-800">{item.percentage}%</span>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </ChartPanel>
    )
}

function PlatformPerformanceChart({ analytics }) {
    const data = analytics?.platform_performance ?? []
    const emptyMessage = analytics && !analytics.available_fields?.platform
        ? 'This dataset has no platform column to compare.'
        : 'No platform performance data is available for this dataset.'

    return (
        <ChartPanel subtitle="Engagement totals and average rate by platform" title="Platform performance">
            {data.length === 0 ? (
                <ChartEmptyState message={emptyMessage} />
            ) : (
                <div className="h-[268px] w-full">
                    <ResponsiveContainer height="100%" minWidth={0} width="100%">
                        <ComposedChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: -22 }}>
                            <CartesianGrid stroke="#edf0f5" strokeDasharray="3 5" vertical={false} />
                            <XAxis axisLine={false} dataKey="platform" tick={{ fill: '#8b94a5', fontSize: 10 }} tickLine={false} tickMargin={9} />
                            <YAxis
                                axisLine={false}
                                tick={{ fill: '#8b94a5', fontSize: 10 }}
                                tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(1)}k` : value}
                                tickLine={false}
                                width={42}
                                yAxisId="engagement"
                            />
                            <YAxis
                                axisLine={false}
                                orientation="right"
                                tick={{ fill: '#8b94a5', fontSize: 10 }}
                                tickFormatter={(value) => `${value}%`}
                                tickLine={false}
                                width={38}
                                yAxisId="rate"
                            />
                            <Tooltip contentStyle={tooltipStyle} />
                            <Legend iconSize={7} iconType="circle" verticalAlign="bottom" wrapperStyle={{ fontSize: '10px', paddingTop: '12px' }} />
                            <Bar dataKey="total_engagement" fill="#6558d9" name="Total engagement" radius={[4, 4, 0, 0]} yAxisId="engagement" />
                            <Line dataKey="average_engagement_rate" dot={{ r: 3 }} name="Average rate" stroke="#4193ee" strokeWidth={2} type="monotone" yAxisId="rate" />
                        </ComposedChart>
                    </ResponsiveContainer>
                </div>
            )}
        </ChartPanel>
    )
}

export { ContentPerformanceChart, EngagementTrendsChart, PlatformPerformanceChart, PostTypeDistributionChart }
