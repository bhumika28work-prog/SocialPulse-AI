
import { useEffect, useState } from 'react'
import { Database, FileSpreadsheet, RefreshCw } from 'lucide-react'
import { getDatasetHistory } from '../api/client.js'

export default function DatasetHistory({ onSelectDataset, selectedDatasetId }) {
    const [history, setHistory] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    async function loadHistory() {
        try {
            setLoading(true)
            setError('')
            const data = await getDatasetHistory()
            setHistory(data.datasets || [])
        } catch (err) {
            setError(err.message || 'Could not load dataset history.')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadHistory()
    }, [])

    return (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-2">
                        <Database className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Dataset History</h2>
                        <p className="text-sm text-gray-500">Previously uploaded datasets</p>
                    </div>
                </div>

                <button
                    onClick={loadHistory}
                    disabled={loading}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw className="h-4 w-4" />
                    Refresh
                </button>
            </div>

            {loading ? (
                <p className="py-6 text-center text-sm text-gray-500">
                    Loading dataset history...
                </p>
            ) : error ? (
                <p className="py-6 text-center text-sm text-red-500">{error}</p>
            ) : history.length === 0 ? (
                <div className="py-8 text-center">
                    <Database className="mx-auto mb-2 h-8 w-8 text-gray-400" />
                    <p className="text-sm text-gray-600">No previous uploads found.</p>
                </div>
            ) : (
                <>
                    <p className="mb-3 text-sm text-gray-500">
                        {history.length} dataset(s) uploaded
                    </p>

                    <div className="space-y-3">
                        {history.map((dataset) => (
                            <div
                                key={dataset.dataset_id}
                                className={`flex items-center justify-between gap-4 rounded-lg border p-3 ${selectedDatasetId === dataset.dataset_id
                                        ? 'border-blue-300 bg-blue-50'
                                        : 'border-gray-100'
                                    }`}
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <FileSpreadsheet className="h-5 w-5 shrink-0 text-green-600" />

                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium text-gray-800">
                                            {dataset.filename}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {new Date(dataset.uploaded_at).toLocaleString()}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            {dataset.total_rows} Posts · ID: {dataset.dataset_id}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    onClick={() => onSelectDataset?.(dataset)}
                                    className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                >
                                    {selectedDatasetId === dataset.dataset_id
                                        ? 'Selected'
                                        : 'View Analytics'}
                                </button>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </section>
    )
}

