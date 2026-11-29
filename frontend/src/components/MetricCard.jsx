import { ArrowUpRight } from 'lucide-react'

function MetricCard({ label, value, change, detail, icon: Icon, tone }) {
    return (
        <article className="rounded-lg border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-[13px] font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-[26px] font-bold leading-none text-slate-900 sm:text-[28px]">{value}</p>
                </div>
                <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${tone}`}>
                    <Icon aria-hidden="true" size={19} strokeWidth={1.9} />
                </span>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px]">
                {change && (
                    <span className="inline-flex items-center gap-0.5 font-semibold text-emerald-600">
                        <ArrowUpRight aria-hidden="true" size={14} strokeWidth={2.4} /> {change}
                    </span>
                )}
                <span className="text-slate-400">{detail}</span>
            </div>
        </article>
    )
}

export default MetricCard
