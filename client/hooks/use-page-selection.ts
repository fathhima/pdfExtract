'use client'

import { useCallback, useMemo, useReducer } from 'react'

type SelectionAction =
  | { type: 'toggle'; page: number }
  | { type: 'remove'; page: number }
  | { type: 'selectAll'; pageCount: number }
  | { type: 'clear' }
  | { type: 'move'; from: number; to: number }

function selectionReducer(state: number[], action: SelectionAction): number[] {
  switch (action.type) {
    case 'toggle':
      return state.includes(action.page)
        ? state.filter((page) => page !== action.page)
        : [...state, action.page]
    case 'remove':
      return state.filter((page) => page !== action.page)
    case 'selectAll': {
      const missing = Array.from({ length: action.pageCount }, (_, i) => i + 1).filter(
        (page) => !state.includes(page),
      )
      return [...state, ...missing]
    }
    case 'clear':
      return []
    case 'move': {
      if (action.from === action.to) return state
      const next = [...state]
      const [moved] = next.splice(action.from, 1)
      next.splice(action.to, 0, moved)
      return next
    }
  }
}

/** Holds the ordered list of selected 1-based page numbers; that order is what gets extracted. */
export function usePageSelection() {
  const [selectedPages, dispatch] = useReducer(selectionReducer, [])

  const positions = useMemo(
    () => new Map(selectedPages.map((page, index) => [page, index + 1])),
    [selectedPages],
  )

  return {
    selectedPages,
    positionOf: useCallback((page: number) => positions.get(page), [positions]),
    toggle: useCallback((page: number) => dispatch({ type: 'toggle', page }), []),
    remove: useCallback((page: number) => dispatch({ type: 'remove', page }), []),
    selectAll: useCallback(
      (pageCount: number) => dispatch({ type: 'selectAll', pageCount }),
      [],
    ),
    clear: useCallback(() => dispatch({ type: 'clear' }), []),
    move: useCallback((from: number, to: number) => dispatch({ type: 'move', from, to }), []),
  }
}
