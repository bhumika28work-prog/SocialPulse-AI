
import { useEffect, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import DashboardPage from './DashboardPage.jsx'
import ContentStudioPage from './ContentStudioPage.jsx'
import EngagementPredictionPage from './EngagementPredictionPage.jsx'
import SocialMediaAnalyticsPage from './SocialMediaAnalyticsPage.jsx'
import SentimentAnalysisPage from './SentimentAnalysisPage.jsx'
import TrendDetectionPage from './TrendDetectionPage.jsx'
import SettingsPage from './SettingsPage.jsx'
import Sidebar from './Sidebar.jsx'
import Topbar from './Topbar.jsx'

const STORAGE_KEY = 'socialpulse-preferences'

const defaultPreferences = {
    defaultPlatform: 'All platforms',
    dateRange: '7',
    theme: 'light',
}

const pageTitles = {
    '/': 'Dashboard',
    '/analytics': 'Social Media Analytics',
    '/predictions': 'Engagement Prediction',
    '/sentiment': 'Sentiment Analysis',
    '/trends': 'Trend Detection',
    '/content-studio': 'AI Content Studio',
    '/settings': 'Settings',
}

function getSavedPreferences() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY)
        return saved
            ? { ...defaultPreferences, ...JSON.parse(saved) }
            : defaultPreferences
    } catch {
        return defaultPreferences
    }
}

function ComingSoonPage({ title }) {
    return (
        <section className="rounded-lg border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <p className="text-sm font-semibold text-violet-700">SocialPulse AI</p>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">{title}</h1>
            <p className="mt-2 text-sm text-slate-500">
                This workspace is ready for its next module.
            </p>
        </section>
    )
}

function AppShell() {
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
    const [preferences, setPreferences] = useState(getSavedPreferences)

    const { pathname } = useLocation()
    const pageTitle = pageTitles[pathname] ?? 'Dashboard'

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences))
    }, [preferences])

    useEffect(() => {
        document.documentElement.classList.toggle(
            'dark',
            preferences.theme === 'dark'
        )
        document.documentElement.style.colorScheme = preferences.theme
    }, [preferences.theme])

    return (
        <div
            className={`min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)] ${preferences.theme === 'dark'
                ? 'bg-slate-950 text-slate-100'
                : 'bg-[#f6f7fb] text-slate-900'
                }`}
        >
            {mobileSidebarOpen && (
                <button
                    aria-label="Close navigation"
                    className="fixed inset-0 z-40 bg-slate-950/35 lg:hidden"
                    onClick={() => setMobileSidebarOpen(false)}
                    type="button"
                />
            )}

            <Sidebar
                mobileOpen={mobileSidebarOpen}
                onNavigate={() => setMobileSidebarOpen(false)}
            />

            <div className="min-w-0">
                <Topbar
                    onMenuClick={() => setMobileSidebarOpen((open) => !open)}
                    pageTitle={pageTitle}
                />

                <main className="mx-auto w-full max-w-[1600px] px-4 pb-8 pt-6 sm:px-6 lg:px-8">
                    <Routes>
                        <Route path="/" element={<DashboardPage preferences={preferences} />} />
                        <Route path="/analytics" element={<SocialMediaAnalyticsPage />} />
                        <Route path="/predictions" element={<EngagementPredictionPage />} />
                        <Route path="/sentiment" element={<SentimentAnalysisPage />} />
                        <Route path="/content-studio" element={<ContentStudioPage />} />
                        <Route path="/trends" element={<TrendDetectionPage />} />
                        <Route
                            path="/settings"
                            element={
                                <SettingsPage
                                    preferences={preferences}
                                    onPreferencesChange={setPreferences}
                                />
                            }
                        />
                        <Route
                            path="*"
                            element={<ComingSoonPage title={pageTitle} />}
                        />
                    </Routes>
                </main>
            </div>
        </div>
    )
}

export default AppShell
