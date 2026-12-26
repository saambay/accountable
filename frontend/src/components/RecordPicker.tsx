import type { UseQueryResult } from '@tanstack/react-query'
import { CheckIcon, ChevronDownIcon } from 'lucide-react'
import { useState, type ReactElement, type Ref } from 'react'
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { boxStyle } from '@/components/ui/box'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { Noun } from './DataTable'
import type { BoxProps } from './Field'
import { messageFor } from './problem'

const MOST_SHOWN = 50
const NONE = 'none'

export interface Choice {
  id: number
  name: string
  /** Tells apart two with the same name. */
  detail: string | null
}

export type Choices<Record extends Choice = Choice> = Pick<UseQueryResult<Record[]>, 'data' | 'error'>

interface RecordPickerProps<Record extends Choice> {
  box: BoxProps
  buttonRef: Ref<HTMLButtonElement>
  noun: Noun
  choices: Choices<Record>
  chosenId: number | null
  /** The chosen record's name, for showing it before the choices have loaded. */
  savedName: string | null
  onChoose: (choice: Record | null) => void
}

/** Finds and links another record, or none. */
export function RecordPicker<Record extends Choice>(props: RecordPickerProps<Record>): ReactElement {
  const { box, buttonRef, noun, choices, chosenId, savedName, onChoose } = props
  const [isOpen, setIsOpen] = useState(false)
  const none = `No ${noun.one}`
  const chosen = choices.data?.find(({ id }) => id === chosenId)?.name ?? savedName

  function choose(choice: Record | null): void {
    onChoose(choice)
    setIsOpen(false)
  }

  return (
    // Modal, so that the list scrolls although it's outside the form's dialog.
    <Popover modal open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        {...box}
        ref={buttonRef}
        // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- Radix adds them
        role="combobox"
        className={`${boxStyle} flex h-11 items-center justify-between gap-2 text-left`}
      >
        <span className={`truncate ${chosenId === null ? 'text-muted-foreground' : ''}`}>
          {chosenId === null ? none : chosen}
        </span>
        <ChevronDownIcon aria-hidden="true" className="size-4.5 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width)">
        <ChoiceList noun={noun} none={none} choices={choices} chosenId={chosenId} onChoose={choose} />
      </PopoverContent>
    </Popover>
  )
}

interface ChoiceListProps<Record extends Choice> extends Pick<
  RecordPickerProps<Record>,
  'noun' | 'choices' | 'chosenId' | 'onChoose'
> {
  none: string
}

function ChoiceList<Record extends Choice>(props: ChoiceListProps<Record>): ReactElement {
  const { noun, none, choices, chosenId, onChoose } = props
  const [search, setSearch] = useState('')
  const wanted = search.trim().toLowerCase()
  const { data: all, error } = choices
  const found = all?.filter(({ name, detail }) => `${name} ${detail ?? ''}`.toLowerCase().includes(wanted)) ?? []

  return (
    // Starts at the current choice, so that Enter keeps it.
    <Command
      shouldFilter={false}
      defaultValue={chosenId === null ? NONE : String(chosenId)}
      label={`Search ${noun.many}`}
    >
      <CommandInput value={search} onValueChange={setSearch} placeholder={`Search ${noun.many}`} />
      <CommandList label={noun.many}>
        {!wanted && (
          <CommandItem value={NONE} onSelect={() => onChoose(null)}>
            <Tick isShown={chosenId === null} />
            {none}
          </CommandItem>
        )}
        {found.slice(0, MOST_SHOWN).map((choice) => (
          <CommandItem key={choice.id} value={String(choice.id)} onSelect={() => onChoose(choice)}>
            <Tick isShown={choice.id === chosenId} />
            <span>
              {choice.name}
              {choice.detail && <span className="block text-xs text-muted-foreground">{choice.detail}</span>}
            </span>
          </CommandItem>
        ))}
      </CommandList>
      <p role="status" className="px-3 text-[13px] text-muted-foreground not-empty:py-2">
        {!all && (error ? messageFor(error) : `Loading ${noun.many}`)}
        {all && wanted && found.length === 0 && `No ${noun.many} match.`}
        {found.length > MOST_SHOWN &&
          `Showing ${MOST_SHOWN} of ${found.length.toLocaleString('en-US')}. Type to find the others.`}
      </p>
    </Command>
  )
}

function Tick({ isShown }: { isShown: boolean }): ReactElement {
  return <CheckIcon aria-hidden="true" className={`size-4 shrink-0 ${isShown ? '' : 'invisible'}`} />
}
