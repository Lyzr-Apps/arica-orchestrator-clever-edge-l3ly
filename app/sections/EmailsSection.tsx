'use client'

import React, { useState, useMemo } from 'react'
import { FiMail, FiSearch, FiUser, FiCalendar, FiTag } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface Email {
  email_id: string; thread_id: string; from: string; subject: string;
  date: string; classification: string; confidence: number;
  summary: string[]; entities: { people: string[]; deadlines: string[]; commitments: string[]; organizations: string[] };
  reply_required: boolean; reply_urgency: string;
}

interface ClassificationBreakdown {
  needs_action: number; fyi: number; follow_up: number; low_priority: number;
}

interface EmailsProps {
  emails: Email[]
  classificationBreakdown: ClassificationBreakdown | null
}

const classColors: Record<string, string> = {
  needs_action: 'bg-destructive/15 text-destructive border-destructive/20',
  follow_up: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
  fyi: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  low_priority: 'bg-muted text-muted-foreground border-border',
}

const classLabels: Record<string, string> = {
  needs_action: 'Needs Action',
  follow_up: 'Follow-Up',
  fyi: 'FYI',
  low_priority: 'Low Priority',
}

const FILTERS = ['all', 'needs_action', 'fyi', 'follow_up', 'low_priority'] as const

export default function EmailsSection({ emails, classificationBreakdown }: EmailsProps) {
  const safeEmails = Array.isArray(emails) ? emails : []
  const [filter, setFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return safeEmails.filter((e) => {
      if (filter !== 'all' && e.classification !== filter) return false
      if (search && !(e.subject ?? '').toLowerCase().includes(search.toLowerCase()) && !(e.from ?? '').toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [safeEmails, filter, search])

  const selected = safeEmails.find((e) => e.email_id === selectedId) || null

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-foreground">Email Intelligence</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {safeEmails.length > 0 ? `${safeEmails.length} emails classified` : 'No emails classified yet -- click Run ARIA to start'}
        </p>
      </div>

      {/* Filter bar */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        {FILTERS.map((f) => {
          const count = f === 'all' ? safeEmails.length : (classificationBreakdown?.[f as keyof ClassificationBreakdown] ?? 0)
          return (
            <Button
              key={f}
              variant={filter === f ? 'default' : 'outline'}
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'All' : classLabels[f] || f}
              <span className="text-[10px] opacity-70">({count})</span>
            </Button>
          )
        })}
        <div className="flex-1" />
        <div className="relative">
          <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            placeholder="Search emails..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-7 text-xs pl-8 w-48"
          />
        </div>
      </div>

      {/* Two-panel layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-5 gap-4 min-h-0">
        {/* Email list */}
        <ScrollArea className="lg:col-span-2 border border-border rounded-md">
          <div className="p-2 space-y-1">
            {filtered.length === 0 ? (
              <p className="text-xs text-muted-foreground py-8 text-center">
                {safeEmails.length === 0 ? 'No emails classified yet -- click Run ARIA to start' : 'No emails match filter'}
              </p>
            ) : (
              filtered.map((email) => (
                <button
                  key={email.email_id}
                  onClick={() => setSelectedId(email.email_id)}
                  className={cn(
                    'w-full text-left p-2.5 rounded-md transition-colors space-y-1',
                    selectedId === email.email_id ? 'bg-accent/20 border border-accent/30' : 'hover:bg-muted/50'
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 shrink-0', classColors[email.classification] || '')}>
                      {classLabels[email.classification] || email.classification}
                    </Badge>
                    {email.reply_required && <FiMail className="w-3 h-3 text-destructive shrink-0" />}
                  </div>
                  <p className="text-xs font-medium text-foreground truncate">{email.subject ?? 'No subject'}</p>
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] text-muted-foreground truncate">{email.from ?? ''}</p>
                    <p className="text-[10px] text-muted-foreground shrink-0">{email.date ?? ''}</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </ScrollArea>

        {/* Detail panel */}
        <div className="lg:col-span-3">
          {selected ? (
            <Card className="bg-card border-border h-full">
              <CardHeader className="pb-3 pt-4 px-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 flex-1 min-w-0">
                    <CardTitle className="text-sm font-medium">{selected.subject ?? 'No subject'}</CardTitle>
                    <p className="text-xs text-muted-foreground">{selected.from ?? ''}</p>
                    <p className="text-[11px] text-muted-foreground">{selected.date ?? ''}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant="outline" className={cn('text-[10px]', classColors[selected.classification] || '')}>
                      {classLabels[selected.classification] || selected.classification}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">Confidence: {Math.round((selected.confidence ?? 0) * 100)}%</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                {selected.reply_required && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-destructive/10 border border-destructive/20">
                    <FiMail className="w-3.5 h-3.5 text-destructive" />
                    <span className="text-xs text-destructive font-medium">Reply Required -- {selected.reply_urgency ?? 'Standard'}</span>
                  </div>
                )}

                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1.5">Summary</p>
                  {Array.isArray(selected.summary) && selected.summary.length > 0 ? (
                    <ul className="space-y-1">
                      {selected.summary.map((s, i) => (
                        <li key={i} className="text-xs text-foreground flex gap-1.5">
                          <span className="text-muted-foreground mt-0.5">-</span>
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-muted-foreground">No summary available</p>
                  )}
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-3">
                  <EntitySection icon={<FiUser className="w-3 h-3" />} label="People" items={selected.entities?.people} />
                  <EntitySection icon={<FiCalendar className="w-3 h-3" />} label="Deadlines" items={selected.entities?.deadlines} />
                  <EntitySection icon={<FiTag className="w-3 h-3" />} label="Commitments" items={selected.entities?.commitments} />
                  <EntitySection icon={<FiTag className="w-3 h-3" />} label="Organizations" items={selected.entities?.organizations} />
                </div>

                <div className="text-[10px] text-muted-foreground">
                  Thread ID: {selected.thread_id ?? 'N/A'} | Email ID: {selected.email_id ?? 'N/A'}
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="h-full flex items-center justify-center border border-border rounded-md">
              <p className="text-xs text-muted-foreground">Select an email to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function EntitySection({ icon, label, items }: { icon: React.ReactNode; label: string; items?: string[] }) {
  const safeItems = Array.isArray(items) ? items : []
  return (
    <div>
      <div className="flex items-center gap-1 mb-1">
        {icon}
        <span className="text-[11px] text-muted-foreground uppercase tracking-wider">{label}</span>
      </div>
      {safeItems.length > 0 ? (
        <div className="flex flex-wrap gap-1">
          {safeItems.map((item, i) => (
            <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">{item}</Badge>
          ))}
        </div>
      ) : (
        <p className="text-[10px] text-muted-foreground">None</p>
      )}
    </div>
  )
}
