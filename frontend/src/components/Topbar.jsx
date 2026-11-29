
import { Activity, Bell, ChevronDown, Menu } from 'lucide-react'

function Topbar({ pageTitle, onMenuClick }) {
    return (
        <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex min-w-0 items-center gap-2 sm:gap-4">
                <button
                    aria-label="Open navigation"
                    className="grid size-9 shrink-0 place-items-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
                    onClick={onMenuClick}
                    type="button"
                >
                    <Menu aria-hidden="true" size={20} />
                </button>

                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-md bg-violet-600 text-white sm:size-8">
                        <Activity aria-hidden="true" size={16} />
                    </span>
                    <span className="whitespace-nowrap text-xs font-bold text-slate-800 dark:text-slate-100 sm:text-sm lg:text-[15px]">
                        SocialPulse <span className="text-violet-600">AI</span>
                    </span>
                </div>

                <span aria-hidden="true" className="hidden h-6 w-px bg-slate-200 dark:bg-slate-700 sm:block" />

                <h1 className="min-w-0 truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100 sm:text-base">
                    {pageTitle}
                </h1>
            </div>

            <div className="ml-3 flex shrink-0 items-center gap-2 sm:gap-4">
                <button
                    aria-label="Notifications"
                    className="relative grid size-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                    type="button"
                >
                    <Bell aria-hidden="true" size={19} strokeWidth={1.8} />
                    <span className="absolute right-[7px] top-[7px] size-2 rounded-full border-2 border-white bg-rose-500 dark:border-slate-900" />
                </button>

                <span aria-hidden="true" className="hidden h-8 w-px bg-slate-200 dark:bg-slate-700 sm:block" />

                <button
                    aria-label="User profile: Alex Morgan"
                    className="flex items-center gap-2 rounded-lg py-1 pl-1 pr-0.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 sm:gap-2.5 sm:pr-1"
                    type="button"
                >
                    <span className="grid size-9 place-items-center rounded-full bg-[#dbeafe] text-xs font-bold text-[#315b96] ring-2 ring-white dark:ring-slate-900">
                        AM
                    </span>

                    <span className="hidden min-w-0 sm:block">
                        <span className="block whitespace-nowrap text-xs font-semibold leading-tight text-slate-800 dark:text-slate-100">
                            Alex Morgan
                        </span>
                        <span className="mt-1 block text-[10px] leading-tight text-slate-500 dark:text-slate-400">
                            Growth team
                        </span>
                    </span>

                    <ChevronDown aria-hidden="true" className="hidden text-slate-400 sm:block" size={15} />
                </button>
            </div>
        </header>
    )
}

export default Topbar
