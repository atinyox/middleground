import { useAppStore } from '../../store/appStore'
import { useMidpointSearch } from '../../hooks/useMidpointSearch'
import { MIN_ADDRESSES } from '../../constants'
import { SEARCH_MODES, type SearchMode } from '../../constants/modes'

export function ModeToggle() {
  const mode = useAppStore((s) => s.mode)
  const { runSearch } = useMidpointSearch()

  const choose = (next: SearchMode) => {
    if (next === mode) return
    const { addresses, setMode, resetSearch } = useAppStore.getState()
    setMode(next)
    if (addresses.filter((a) => a.geocoded).length >= MIN_ADDRESSES) runSearch()
    else resetSearch() // don't leave the old mode's results under the new heading
  }

  return (
    <div role="group" aria-label="What to search for" className="flex rounded-lg bg-gray-100 p-0.5">
      {(Object.keys(SEARCH_MODES) as SearchMode[]).map((m) => (
        <button
          key={m}
          onClick={() => choose(m)}
          aria-label={SEARCH_MODES[m].label}
          aria-pressed={m === mode}
          title={SEARCH_MODES[m].label}
          className={`select-none rounded-md px-2 py-1.5 text-lg leading-none transition-all
            ${m === mode ? 'bg-white shadow-sm' : 'opacity-50 hover:opacity-100'}`}
        >
          {SEARCH_MODES[m].emoji}
        </button>
      ))}
    </div>
  )
}
