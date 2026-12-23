import { useAppStore } from '../../store/appStore'
import { SEARCH_MODES } from '../../constants/modes'

export function EmptyState() {
  const mode = useAppStore((s) => s.mode)

  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
      <div className="text-4xl mb-3">📍</div>
      <p className="text-sm text-gray-500">
        Enter addresses above and click <strong>Find Midpoint</strong> to discover {SEARCH_MODES[mode].plural} near your meeting point.
      </p>
    </div>
  )
}
