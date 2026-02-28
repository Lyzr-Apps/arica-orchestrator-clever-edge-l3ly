'use client'

import React from 'react'
import { FiSun, FiAlertTriangle, FiCheckSquare, FiClock, FiZap, FiMail } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface MorningBriefData {
  brief_date?: string
  generated_at?: string
  top_action_emails?: { email_id: string; from: string; subject: string; summary: string[]; reply_urgency: string }[]
  top_ranked_tasks?: { task_id: string; title: string; priority_score: number; ownership: string; deadline: string }[]
  overdue_items?: { task_id: string; title: string; deadline: string; days_overdue: number }[]
  follow_ups_due?: { item_id: string; title: string; follow_up_condition: string; owner: string }[]
  yesterdays_unfinished?: { task_id: string; title: string; priority_score: number }[]
  knowledge_insight?: { insight: string; related_nodes: string[]; relevance: string }
  conflicts?: { conflict_type: string; description: string; affected_items: string[]; suggested_resolution: string }[]
  summary_stats?: { total_action_items: number; total_overdue: number; total_follow_ups: number; total_conflicts: number }
}

interface MorningBriefProps {
  briefData: MorningBriefData | null
  isGenerating: boolean
  onGenerate: () => void
  error: string
}

export default function MorningBriefSection({ briefData, isGenerating, onGenerate, error }: MorningBriefProps) {
  const topEmails = Array.isArray(briefData?.top_action_emails) ? briefData.top_action_emails : []
  const topTasks = Array.isArray(briefData?.top_ranked_tasks) ? briefData.top_ranked_tasks : []
  const overdueItems = Array.isArray(briefData?.overdue_items) ? briefData.overdue_items : []
  const followUps = Array.isArray(briefData?.follow_ups_due) ? briefData.follow_ups_due : []
  const unfinished = Array.isArray(briefData?.yesterdays_unfinished) ? briefData.yesterdays_unfinished : []
  const conflicts = Array.isArray(briefData?.conflicts) ? briefData.conflicts : []
  const stats = briefData?.summary_stats
  const insight = briefData?.knowledge_insight

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Morning Brief</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {briefData?.generated_at ? `Generated: ${briefData.generated_at}` : 'No morning brief generated yet -- click Generate Brief'}
          </p>
        </div>
        <Button onClick={onGenerate} disabled={isGenerating} className="gap-2">
          {isGenerating ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <FiSun className="w-3.5 h-3.5" />
              Generate Brief Now
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="px-3 py-2 mb-4 rounded-md bg-destructive/10 border border-destructive/20 text-xs text-destructive">{error}</div>
      )}

      {isGenerating && (
        <div className="space-y-3 mb-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}

      {!briefData && !isGenerating && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center space-y-2">
            <FiSun className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground">No morning brief generated yet</p>
            <p className="text-xs text-muted-foreground">Click Generate Brief to get your daily briefing</p>
          </div>
        </div>
      )}

      {briefData && !isGenerating && (
        <ScrollArea className="flex-1">
          <div className="space-y-4 pr-2">
            {/* Summary Stats */}
            {stats && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <MiniStat label="Action Items" value={stats.total_action_items ?? 0} icon={<FiMail className="w-3.5 h-3.5" />} />
                <MiniStat label="Overdue" value={stats.total_overdue ?? 0} icon={<FiAlertTriangle className="w-3.5 h-3.5" />} danger={( stats.total_overdue ?? 0) > 0} />
                <MiniStat label="Follow-ups" value={stats.total_follow_ups ?? 0} icon={<FiClock className="w-3.5 h-3.5" />} />
                <MiniStat label="Conflicts" value={stats.total_conflicts ?? 0} icon={<FiZap className="w-3.5 h-3.5" />} danger={(stats.total_conflicts ?? 0) > 0} />
              </div>
            )}

            {/* Conflicts Alert */}
            {conflicts.length > 0 && (
              <Card className="bg-destructive/5 border-destructive/20">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm font-medium text-destructive flex items-center gap-2">
                    <FiAlertTriangle className="w-4 h-4" /> Scheduling Conflicts
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4 space-y-3">
                  {conflicts.map((c, i) => (
                    <div key={i} className="p-2.5 rounded-md bg-destructive/10 border border-destructive/15 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-destructive border-destructive/30">{c.conflict_type ?? 'Conflict'}</Badge>
                      </div>
                      <p className="text-xs text-foreground">{c.description ?? ''}</p>
                      {Array.isArray(c.affected_items) && c.affected_items.length > 0 && (
                        <p className="text-[11px] text-muted-foreground">Affected: {c.affected_items.join(', ')}</p>
                      )}
                      {c.suggested_resolution && (
                        <p className="text-[11px] text-green-400">Resolution: {c.suggested_resolution}</p>
                      )}
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Top Action Emails */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <FiMail className="w-4 h-4 text-destructive" /> Top Action Emails
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {topEmails.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-3 text-center">No action emails</p>
                ) : (
                  <div className="space-y-2">
                    {topEmails.map((email, i) => (
                      <div key={email.email_id ?? i} className="p-2.5 rounded-md bg-muted/50 border border-border/50 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium text-foreground truncate flex-1">{email.subject ?? 'No subject'}</p>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 ml-2 shrink-0">{email.reply_urgency ?? 'standard'}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{email.from ?? ''}</p>
                        {Array.isArray(email.summary) && email.summary.map((s, j) => (
                          <p key={j} className="text-[11px] text-muted-foreground">- {s}</p>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Top Ranked Tasks */}
            <Card className="bg-card border-border">
              <CardHeader className="pb-2 pt-3 px-4">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <FiCheckSquare className="w-4 h-4 text-yellow-400" /> Top Ranked Tasks
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                {topTasks.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-3 text-center">No ranked tasks</p>
                ) : (
                  <div className="space-y-2">
                    {topTasks.map((task, i) => (
                      <div key={task.task_id ?? i} className="flex items-center gap-3 p-2.5 rounded-md bg-muted/50 border border-border/50">
                        <span className={cn('text-sm font-mono font-semibold', (task.priority_score ?? 0) >= 80 ? 'text-destructive' : (task.priority_score ?? 0) >= 50 ? 'text-yellow-400' : 'text-muted-foreground')}>{task.priority_score ?? 0}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{task.title ?? 'Untitled'}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', task.ownership === 'you_owe' ? 'bg-orange-500/15 text-orange-400' : 'bg-cyan-500/15 text-cyan-400')}>
                              {task.ownership === 'you_owe' ? 'You Owe' : 'They Owe'}
                            </Badge>
                            {task.deadline && <span className="text-[10px] text-muted-foreground">{task.deadline}</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Overdue Items */}
              <Card className="bg-card border-border">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm font-medium text-destructive">Overdue Items</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {overdueItems.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3 text-center">No overdue items</p>
                  ) : (
                    <div className="space-y-2">
                      {overdueItems.map((item, i) => (
                        <div key={item.task_id ?? i} className="p-2 rounded-md bg-destructive/5 border border-destructive/15 flex items-center justify-between">
                          <p className="text-xs text-foreground truncate flex-1">{item.title ?? ''}</p>
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-destructive border-destructive/30 ml-2 shrink-0">{item.days_overdue ?? 0}d late</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Follow-ups Due */}
              <Card className="bg-card border-border">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm font-medium text-blue-400">Follow-ups Due</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {followUps.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3 text-center">No follow-ups due</p>
                  ) : (
                    <div className="space-y-2">
                      {followUps.map((fu, i) => (
                        <div key={fu.item_id ?? i} className="p-2 rounded-md bg-blue-500/5 border border-blue-500/15">
                          <p className="text-xs text-foreground">{fu.title ?? ''}</p>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{fu.follow_up_condition ?? ''} | {fu.owner ?? ''}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Yesterday's Unfinished */}
              <Card className="bg-card border-border">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm font-medium">Yesterday&apos;s Unfinished</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {unfinished.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3 text-center">All caught up</p>
                  ) : (
                    <div className="space-y-2">
                      {unfinished.map((t, i) => (
                        <div key={t.task_id ?? i} className="flex items-center justify-between p-2 rounded-md bg-muted/50 border border-border/50">
                          <p className="text-xs text-foreground truncate flex-1">{t.title ?? ''}</p>
                          <span className="text-[10px] font-mono text-muted-foreground ml-2">{t.priority_score ?? 0}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Knowledge Insight */}
              <Card className="bg-card border-border">
                <CardHeader className="pb-2 pt-3 px-4">
                  <CardTitle className="text-sm font-medium text-purple-400">Knowledge Insight</CardTitle>
                </CardHeader>
                <CardContent className="px-4 pb-4">
                  {insight ? (
                    <div className="space-y-2">
                      <p className="text-xs text-foreground">{insight.insight ?? ''}</p>
                      {Array.isArray(insight.related_nodes) && insight.related_nodes.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {insight.related_nodes.map((n, i) => <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">{n}</Badge>)}
                        </div>
                      )}
                      {insight.relevance && <p className="text-[10px] text-muted-foreground">Relevance: {insight.relevance}</p>}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-3 text-center">No insight available</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {briefData?.brief_date && (
              <p className="text-[10px] text-muted-foreground text-center">Brief Date: {briefData.brief_date}</p>
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}

function MiniStat({ label, value, icon, danger }: { label: string; value: number; icon: React.ReactNode; danger?: boolean }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-3 flex items-center gap-2">
        <div className={cn('p-1.5 rounded-md', danger ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground')}>{icon}</div>
        <div>
          <p className={cn('text-lg font-semibold', danger ? 'text-destructive' : 'text-foreground')}>{value}</p>
          <p className="text-[10px] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}
