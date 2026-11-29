import { ArrowUpRight, Camera, Heart, MessageCircle, Send } from 'lucide-react'
import { Link } from 'react-router-dom'

function formatCount(value) {
    return Number(value ?? 0).toLocaleString()
}

function formatDate(value) {
    if (!value) return 'Date unavailable'
    const date = new Date(`${value}T00:00:00`)
    return Number.isNaN(date.getTime())
        ? 'Date unavailable'
        : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function RecentPostsTable({ posts = [], analyticsAvailable, availableFields }) {
    return (
        <section className="min-w-0 overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5">
                <div>
                    <h2 className="text-sm font-semibold text-slate-900">Recent posts</h2>
                    <p className="mt-1 text-[11px] text-slate-500">
                        {availableFields?.posting_date ? 'Most recent first' : 'Uploaded dataset records'}
                    </p>
                </div>
                <Link className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-violet-700 hover:text-violet-900" to="/analytics">
                    View all <ArrowUpRight aria-hidden="true" size={14} />
                </Link>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] border-collapse text-left">
                    <thead>
                        <tr className="border-y border-slate-100 bg-slate-50/70 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                            <th className="px-5 py-3">Post</th>
                            <th className="px-4 py-3">Published</th>
                            <th className="px-4 py-3 text-right">Reach</th>
                            <th className="px-4 py-3 text-right">Engagement</th>
                            <th className="px-5 py-3 text-right">Rate</th>
                        </tr>
                    </thead>
                    {posts.length > 0 ? (
                        <tbody>
                            {posts.map((post, index) => (
                                <tr className="border-b border-slate-100 last:border-0" key={post.post_id || `${post.posting_date || 'undated'}-${index}`}>
                                    <td className="px-5 py-3">
                                        <div className="flex items-center gap-3">
                                            <span className="grid size-10 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-500">
                                                <Camera aria-hidden="true" size={16} />
                                            </span>
                                            <div className="min-w-0">
                                                <p className="max-w-[190px] truncate text-xs font-semibold text-slate-800">{post.caption || 'Untitled post'}</p>
                                                <p className="mt-1 text-[10px] text-slate-500">
                                                    {[post.platform, post.post_type].filter(Boolean).join(' · ') || 'Post type unavailable'}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-[11px] text-slate-500">{formatDate(post.posting_date)}</td>
                                    <td className="px-4 py-3 text-right text-xs font-medium text-slate-700">{formatCount(post.reach)}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-end gap-2.5 text-[10px] text-slate-500">
                                            <span className="inline-flex items-center gap-1" title="Likes"><Heart aria-hidden="true" size={12} /> {formatCount(post.likes)}</span>
                                            <span className="inline-flex items-center gap-1" title="Comments"><MessageCircle aria-hidden="true" size={12} /> {formatCount(post.comments)}</span>
                                            <span className="inline-flex items-center gap-1" title="Shares"><Send aria-hidden="true" size={11} /> {formatCount(post.shares)}</span>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-5 py-3 text-right text-xs font-semibold text-emerald-700">{Number(post.engagement_rate ?? 0).toFixed(2)}%</td>
                                </tr>
                            ))}
                        </tbody>
                    ) : (
                        <tbody>
                            <tr>
                                <td className="px-5 py-10 text-center text-xs text-slate-500" colSpan={5}>
                                    {analyticsAvailable ? 'No post records are available in this dataset.' : 'Upload a dataset to see its recent posts.'}
                                </td>
                            </tr>
                        </tbody>
                    )}
                </table>
            </div>
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">
                <span>{posts.length} {posts.length === 1 ? 'post' : 'posts'} returned</span>
                <span>{availableFields?.posting_date ? 'Sorted by posting date' : 'Posting date not supplied'}</span>
            </div>
        </section>
    )
}

export default RecentPostsTable
