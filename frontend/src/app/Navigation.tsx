import { BriefcaseBusiness, Building, LayoutDashboard, SquareKanban, UserRound } from 'lucide-react'
import type { ReactElement } from 'react'
import { NavLink } from 'react-router'
import { ModeToggle } from './ModeToggle'

const SECTIONS = [
  { name: 'Dashboard', address: '/', Icon: LayoutDashboard },
  { name: 'Organizations', address: '/organizations', Icon: Building },
  { name: 'Contacts', address: '/contacts', Icon: UserRound },
  { name: 'Deals', address: '/deals', Icon: BriefcaseBusiness },
  { name: 'Pipeline', address: '/pipeline', Icon: SquareKanban },
]

export function Navigation(): ReactElement {
  return (
    <div className="sticky top-0 h-screen py-5 pl-5">
      <div className="flex h-full flex-col items-center overflow-y-auto rounded-panel bg-card px-2 py-5.5">
        <div
          aria-hidden="true"
          className="size-11 rounded-[14px] bg-midnight text-center text-2xl leading-11 font-bold text-sea-green"
        >
          A
        </div>
        <div className="mt-2 mb-6.5 text-[12.5px] font-bold">Accountable</div>
        <nav aria-label="Sections" className="w-full space-y-1">
          {SECTIONS.map(({ name, address, Icon }) => (
            <NavLink
              key={name}
              to={address}
              className="flex flex-col items-center gap-1.5 rounded-2xl py-3 text-xs font-medium text-muted-foreground hover:bg-background aria-[current=page]:bg-chosen aria-[current=page]:font-semibold aria-[current=page]:text-chosen-foreground"
            >
              <Icon aria-hidden="true" className="size-5.5" strokeWidth={1.8} />
              {name}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto w-full pt-4">
          <ModeToggle />
        </div>
      </div>
    </div>
  )
}
