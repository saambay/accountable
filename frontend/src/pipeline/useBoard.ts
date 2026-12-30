import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { request } from '@/api/client'
import type { Deal } from '@/api/types'
import { messageFor } from '@/components/problem'
import { moveCard, putCard, type Board, type Move, type Place } from './board'

const PIPELINE = ['pipeline']

interface NamedMove extends Move {
  name: string
}

interface LoadedBoard {
  /** What's saved, with the moves that are still being saved made on top. */
  board: Board | undefined
  error: Error | null
  retry: () => void
  move: (deal: Deal, place: Place) => void
}

/**
 * The pipeline, which changes as soon as a card moves. A move that can't be saved is no longer
 * made on top of what's saved, so its card goes back and any later moves stay.
 */
export function useBoard(): LoadedBoard {
  const queryClient = useQueryClient()
  const {
    data: saved,
    error,
    refetch,
  } = useQuery({
    queryKey: PIPELINE,
    queryFn: () => request<Board>('GET', '/pipeline'),
  })
  // Kept here, and not read from TanStack Query, which would tell the board a moment after the card is
  // dropped. Until then the card would jump back to where it was, and lose the focus.
  const [unsaved, setUnsaved] = useState<NamedMove[]>([])
  const { mutate } = useMutation({
    // One at a time, in order, since a move can depend on the one before.
    scope: { id: 'moves' },
    networkMode: 'always',
    mutationFn: ({ id, stage, beforeId }: NamedMove) =>
      request<Deal>('POST', `/deals/${id}/move`, { stage, before_deal_id: beforeId }),
    onSuccess: async (deal, { beforeId }) => {
      // A board asked for before this move was saved would put the card back.
      await queryClient.cancelQueries({ queryKey: PIPELINE })
      queryClient.setQueryData<Board>(PIPELINE, (board) => board && putCard(board, deal, beforeId))
    },
    onError: (problem, { name }) => toast(`${name} wasn't moved. ${messageFor(problem)}`),
    onSettled: (_deal, _problem, settled) => {
      setUnsaved((moves) => moves.filter((made) => made !== settled))
      // Not waited for, so the next move can be saved meanwhile.
      void queryClient.invalidateQueries()
    },
  })

  function move({ id, name }: Deal, place: Place): void {
    const made = { id, name, ...place }
    setUnsaved((moves) => [...moves, made])
    mutate(made)
  }

  return {
    board: useMemo(() => saved && unsaved.reduce(moveCard, saved), [saved, unsaved]),
    error,
    retry: () => void refetch(),
    move,
  }
}
