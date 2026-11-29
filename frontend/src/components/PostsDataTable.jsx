import { Camera } from 'lucide-react'

function formatNumber(value) {
    return Number(value ?? 0).toLocaleString()
}

function formatDate(value) {
    if (!value) return '—'
    const date = new Date(`${value}T00:00:00`)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function PostsDataTable({ posts = [], isLoading, title = 'Posts data', subtitle }) {
    return (
        <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                    <p className="mt-1 text-[11px] text-slate-500">{subtitle || `${posts.length.toLocaleString()} matching posts`}</p>
                </div>
            </div>
            <div className="max-h-[520px] overflow-auto">
                <table className="w-full min-w-[1180px] border-collapse text-left">
                    <thead className="sticky top-0 z-10 bg-slate-50/95">
                        <tr className="border-y border-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            <th className="px-4 py-3">Post ID</th>
                            <th className="px-4 py-3">Platform</th>
                            <th className="px-4 py-3">Caption</th>
                            <th className="px-4 py-3">Post type</th>
                            <th className="px-4 py-3 text-right">Likes</th>
                            <th className="px-4 py-3 text-right">Comments</th>
                            <th className="px-4 py-3 text-right">Shares</th>
                            <th className="px-4 py-3 text-right">Reach</th>
                            <th className="px-4 py-3 text-right">Impressions</th>
                            <th className="px-4 py-3 text-right">Engagement rate</th>
                            <th className="px-4 py-3">Posting date</th>
                        </tr>
                    </thead>
                    <tbody>
                        {posts.length > 0 ? posts.map((post, index) => (
                            <tr className="border-b border-slate-100 last:border-0" key={post.post_id || `${post.posting_date || 'undated'}-${index}`}>
                                <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">{post.post_id || '—'}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{post.platform || '—'}</td>
                                <td className="max-w-[240px] px-4 py-3">
                                    <span className="flex items-center gap-2 text-xs text-slate-700">
                                        <Camera aria-hidden="true" className="shrink-0 text-slate-400" size={14} />
                                        <span className="truncate" title={post.caption || ''}>{post.caption || '—'}</span>
                                    </span>
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{post.post_type || '—'}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-slate-700">{formatNumber(post.likes)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-slate-700">{formatNumber(post.comments)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-slate-700">{formatNumber(post.shares)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-slate-700">{formatNumber(post.reach)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs tabular-nums text-slate-700">{formatNumber(post.impressions)}</td>
                                <td className="whitespace-nowrap px-4 py-3 text-right text-xs font-medium tabular-nums text-emerald-700">{Number(post.engagement_rate ?? 0).toFixed(2)}%</td>
                                <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{formatDate(post.posting_date)}</td>
                            </tr>
                        )) : (
                            <tr>
                                <td className="px-4 py-12 text-center text-xs text-slate-500" colSpan={11}>
                                    {isLoading ? 'Loading post records…' : 'No post records match the selected filters.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    )
}

export default PostsDataTable
