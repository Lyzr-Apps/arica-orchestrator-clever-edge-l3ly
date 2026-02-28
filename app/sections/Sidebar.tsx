'use client'

import React from 'react'
import { FiGrid, FiMail, FiCheckSquare, FiShare2, FiSun, FiSettings } from 'react-icons/fi'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

export type ScreenId = 'dashboard' | 'emails' | 'tasks' | 'knowledge' | 'brief' | 'settings'

interface SidebarProps {
  activeScreen: ScreenId
  onNavigate: (screen: ScreenId) => void
  emailCount: number
  taskCount: number
  overdueCount: number
}

const navItems: { id: ScreenId; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <FiGrid className="w-4 h-4" /> },
  { id: 'emails', label: 'Emails', icon: <FiMail className="w-4 h-4" /> },
  { id: 'tasks', label: 'Tasks', icon: <FiCheckSquare className="w-4 h-4" /> },
  { id: 'knowledge', label: 'Knowledge Graph', icon: <FiShare2 className="w-4 h-4" /> },
  { id: 'brief', label: 'Morning Brief', icon: <FiSun className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <FiSettings className="w-4 h-4" /> },
]

export default function Sidebar({ activeScreen, onNavigate, emailCount, taskCount, overdueCount }: SidebarProps) {
  function getBadgeCount(id: ScreenId): number | null {
    if (id === 'emails' && emailCount > 0) return emailCount
    if (id === 'tasks' && taskCount > 0) return taskCount
    return null
  }

  return (
    <aside className="w-56 min-h-screen bg-card border-r border-border flex flex-col">
      <div className="px-4 py-5 border-b border-border">
        <h1 className="text-base font-semibold text-foreground tracking-tight">ARIA</h1>
        <p className="text-[11px] text-muted-foreground mt-0.5">AI Chief of Staff</p>
      </div>

      <nav className="flex-1 px-2 py-3 space-y-0.5">
        {navItems.map((item) => {
          const isActive = activeScreen === item.id
          const badgeCount = getBadgeCount(item.id)
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors',
                isActive
                  ? 'bg-accent text-accent-foreground font-medium'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {item.icon}
              <span className="flex-1 text-left">{item.label}</span>
              {badgeCount !== null && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 min-w-[18px] justify-center">
                  {badgeCount}
                </Badge>
              )}
            </button>
          )
        })}
      </nav>

      {overdueCount > 0 && (
        <div className="mx-3 mb-3 px-3 py-2 rounded-md bg-destructive/10 border border-destructive/20">
          <p className="text-[11px] text-destructive font-medium">{overdueCount} Overdue</p>
        </div>
      )}

      <div className="px-4 py-3 border-t border-border">
        <p className="text-[10px] text-muted-foreground">ARIA v1.0</p>
      </div>
    </aside>
  )
}
