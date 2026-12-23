import { useEffect, useRef, useState } from 'react'
import { useAppStore, selectCanRemove } from '../../store/appStore'
import { suggestAddresses, type AddressSuggestion } from '../../utils/geocode'
import type { AddressEntry } from '../../types'

interface Props {
  entry: AddressEntry
  index: number
}

const MIN_QUERY_LENGTH = 3
const DEBOUNCE_MS = 300

export function AddressInput({ entry, index }: Props) {
  const { updateAddress, removeAddress, setDraggingPinId } = useAppStore()
  const canRemove = useAppStore(selectCanRemove)
  const [query, setQuery] = useState('') // what the user is typing; '' once settled
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [active, setActive] = useState(0)
  const listId = `address-suggestions-${entry.id}`
  const boxRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSuggestions([])
    setMessage(null)
    setActive(0)
    if (query.trim().length < MIN_QUERY_LENGTH) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const near = useAppStore.getState().addresses.find((a) => a.geocoded)?.geocoded
        const results = await suggestAddresses(query.trim(), near ?? undefined, controller.signal)
        if (controller.signal.aborted) return
        setSuggestions(results)
        if (results.length === 0) setMessage('No matches. Try just the street and city.')
      } catch {
        if (!controller.signal.aborted) setMessage('Address lookup is busy. Try again in a moment.')
      }
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const choose = (s: AddressSuggestion) => {
    updateAddress(entry.id, s.label, s.location)
    setQuery('')
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') setQuery('')
    if (suggestions.length === 0) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((i) => (i + step + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(suggestions[active])
    }
  }

  const isOpen = suggestions.length > 0 || message !== null

  return (
    <div className="flex items-center gap-2">
      <span
        className="flex-shrink-0 w-6 h-6 rounded-full bg-blue-500 text-white text-xs font-bold flex items-center justify-center cursor-grab active:cursor-grabbing select-none"
        draggable
        title="Drag onto map to place pin"
        onDragStart={(e) => {
          const ghost = document.createElement('canvas')
          ghost.width = 1
          ghost.height = 1
          e.dataTransfer.setDragImage(ghost, 0, 0)
          e.dataTransfer.setData('addressId', entry.id)
          e.dataTransfer.effectAllowed = 'move'
          setDraggingPinId(entry.id)
        }}
        onDragEnd={() => setDraggingPinId(null)}
      >
        {index + 1}
      </span>
      <div
        ref={boxRef}
        className="relative flex-1"
        onBlur={(e) => {
          if (!boxRef.current?.contains(e.relatedTarget)) setQuery('')
        }}
      >
        <input
          type="text"
          role="combobox"
          aria-label={`Address ${index + 1}`}
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={suggestions.length > 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={entry.raw}
          onChange={(e) => {
            updateAddress(entry.id, e.target.value, null)
            setQuery(e.target.value)
          }}
          onKeyDown={handleKeyDown}
          placeholder={`Address ${index + 1}`}
          className={`w-full rounded-lg border px-3 py-2 text-base md:text-sm outline-none transition-colors
            ${entry.geocoded
              ? 'border-green-400 bg-green-50 pr-7 focus:border-green-500'
              : 'border-gray-300 bg-white focus:border-blue-400'
            }`}
        />
        {entry.geocoded && (
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-green-500 text-xs">✓</span>
        )}
        {isOpen && (
          <ul
            id={listId}
            role="listbox"
            className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
          >
            {message && <li className="px-3 py-2 text-sm text-gray-500">{message}</li>}
            {suggestions.map((s, i) => (
              <li
                key={s.label}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                // Keep focus in the input so the list isn't closed before the tap lands
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(s)}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2.5 text-sm text-gray-700 ${i === active ? 'bg-blue-50' : ''}`}
              >
                {s.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      {canRemove && (
        <button
          onClick={() => removeAddress(entry.id)}
          className="flex-shrink-0 text-gray-400 hover:text-red-500 transition-colors text-xl leading-none"
          aria-label="Remove address"
        >
          ×
        </button>
      )}
    </div>
  )
}
