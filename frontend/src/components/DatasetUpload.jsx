import { useRef } from 'react'
import { Upload } from 'lucide-react'

function DatasetUpload({ disabled, onFileSelected }) {
  const inputRef = useRef(null)

  function handleFileChange(event) {
    const file = event.target.files?.[0]
    if (file) {
      onFileSelected(file)
    }
    event.target.value = ''
  }

  return (
    <>
      <input
        accept=".csv,.xlsx,.xls"
        aria-label="Choose a CSV or Excel dataset"
        className="sr-only"
        disabled={disabled}
        onChange={handleFileChange}
        ref={inputRef}
        type="file"
      />
      <button
        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-violet-600 px-3.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60 sm:px-4"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        type="button"
      >
        <Upload aria-hidden="true" size={15} />
        {disabled ? 'Uploading…' : 'Upload dataset'}
      </button>
    </>
  )
}

export default DatasetUpload
