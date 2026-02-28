'use client'

import React from 'react'
import { FiMail, FiCheckSquare, FiShare2, FiAlertTriangle, FiPlay, FiClock } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'

interface Email {
  email_id: string; thread_id: string; from: string; subject: string;
  date: string; classification: string; confidence: number;
  summary: string[]; entities: { people: string[]; deadlines: string[]; commitments: string[]; organizations: string[] };
  reply_required: boolean; reply_urgency: string;
}

interface Task {
  task_id: string; title: string; description: string; source: string;
  source_email_id: string; priority_score: number;
  priority_breakdown: { deadline_weight: number; importance_weight: number; ownership_weight: number };
  ownership: string; owner_name: string; deadline: string;
  status: string; follow_up_condition: string; created_at: string;
}

interface GraphNode {
  node_id: string; type: string; label: string; description: string;
  metadata: { source: string; created_at: string; confidence: number };
  tags: string[];
}

interface ClassificationBreakdown {
  needs_action: number; fyi: number; follow_up: number; low_priority: number;
}

interface ProcessingSummary {
  total_emails_processed: number; total_tasks_extracted: number;
  total_graph_nodes: number; total_graph_edges: number; processing_timestamp: string;
}

interface DashboardProps {
  emails: Email[]
  tasks: Task[]
  nodes: GraphNode[]
  classificationBreakdown: ClassificationBreakdown | null
  processingSummary: ProcessingSummary | null
  overdueCount: number
  ownershipBreakdown: { you_owe: number; they_owe: number } | null
  isRunning: boolean
  runStep: string
  lastSync: string
  onRunAria: () => void
  onNavigate: (screen: string) => void
}

function StatCard({ icon, label, value, accent }: { icon: React.ReactNode; label: string; value: number | string; accent?: string }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={cn('p-2 rounded-md', accent || 'bg-muted')}>
          {icon}
        </div>
        <div>
          <p className="text-xl font-semibold text-foreground">{value}</p>
          <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

const classColors: Record<string, string> = {
  needs_action: 'bg-destructive/15 text-destructive border-destructive/20',
  follow_up: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20',
  fyi: 'bg-blue-500/15 text-blue-400 border-blue-500/20',
  low_priority: 'bg-muted text-muted-foreground border-border',
}

export default function DashboardSection({
  emails, tasks, nodes, classificationBreakdown, processingSummary,
  overdueCount, ownershipBreakdown, isRunning, runStep, lastSync, onRunAria, onNavigate
}: DashboardProps) {
  const safeEmails = Array.isArray(emails) ? emails : []
  const safeTasks = Array.isArray(tasks) ? tasks : []
  const safeNodes = Array.isArray(nodes) ? nodes : []
  const needsAction = classificationBreakdown?.needs_action ?? 0
  const followUps = classificationBreakdown?.follow_up ?? 0

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Dashboard</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lastSync ? `Last sync: ${lastSync}` : 'No sync yet -- run ARIA to get started'}
          </p>
        </div>
        <Button onClick={onRunAria} disabled={isRunning} className="gap-2">
          {isRunning ? (
            <>
              <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              {runStep}
            </>
          ) : (
            <>
              <FiPlay className="w-3.5 h-3.5" />
              Run ARIA
            </>
          )}
        </Button>
      </div>

      {/* Loading skeleton */}
      {isRunning && (
        <Card className="bg-card border-border">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span className="w-3.5 h-3.5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
              {runStep}
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={<FiAlertTriangle className="w-4 h-4 text-destructive" />} label="Action Items" value={needsAction} accent="bg-destructive/10" />
        <StatCard icon={<FiCheckSquare className="w-4 h-4 text-yellow-400" />} label="Overdue Tasks" value={overdueCount} accent="bg-yellow-500/10" />
        <StatCard icon={<FiClock className="w-4 h-4 text-blue-400" />} label="Follow-ups" value={followUps} accent="bg-blue-500/10" />
        <StatCard icon={<FiShare2 className="w-4 h-4 text-green-400" />} label="Graph Nodes" value={processingSummary?.total_graph_nodes ?? safeNodes.length} accent="bg-green-500/10" />
      </div>

      {/* Three-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Email Summary */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Recent Emails</CardTitle>
              <button onClick={() => onNavigate('emails')} className="text-[11px] text-accent-foreground hover:underline">View all</button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {safeEmails.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No emails classified yet -- click Run ARIA to start</p>
            ) : (
              <ScrollArea className="h-[240px]">
                <div className="space-y-2">
                  {safeEmails.slice(0, 10).map((email) => (
                    <div key={email.email_id} className="p-2.5 rounded-md bg-muted/50 border border-border/50 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', classColors[email.classification] || 'bg-muted text-muted-foreground')}>
                          {(email.classification ?? '').replace('_', ' ')}
                        </Badge>
                        {email.reply_required && <FiMail className="w-3 h-3 text-destructive" />}
                      </div>
                      <p className="text-xs font-medium text-foreground truncate">{email.subject ?? 'No subject'}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{email.from ?? ''}</p>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Task Overview */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Top Tasks</CardTitle>
              <button onClick={() => onNavigate('tasks')} className="text-[11px] text-accent-foreground hover:underline">View all</button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {safeTasks.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">No tasks extracted -- run ARIA or add manually</p>
            ) : (
              <ScrollArea className="h-[240px]">
                <div className="space-y-2">
                  {safeTasks.slice(0, 10).map((task) => (
                    <div key={task.task_id} className="p-2.5 rounded-md bg-muted/50 border border-border/50 space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-foreground truncate flex-1">{task.title ?? 'Untitled'}</p>
                        <span className="text-[10px] font-mono text-accent-foreground ml-2">{task.priority_score ?? 0}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', task.ownership === 'you_owe' ? 'bg-orange-500/15 text-orange-400' : 'bg-cyan-500/15 text-cyan-400')}>
                          {task.ownership === 'you_owe' ? 'You Owe' : 'They Owe'}
                        </Badge>
                        {task.deadline && <span className="text-[10px] text-muted-foreground">{task.deadline}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        {/* Knowledge Graph Preview */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2 pt-4 px-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium">Knowledge Graph</CardTitle>
              <button onClick={() => onNavigate('knowledge')} className="text-[11px] text-accent-foreground hover:underline">View all</button>
            </div>
          </CardHeader>
          <CardContent className="px-4 pb-4">
            {safeNodes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">Knowledge graph is empty -- run ARIA to populate</p>
            ) : (
              <ScrollArea className="h-[240px]">
                <div className="space-y-2">
                  {safeNodes.slice(0, 5).map((node) => {
                    const typeColor = getNodeTypeColor(node.type)
                    return (
                      <div key={node.node_id} className="p-2.5 rounded-md bg-muted/50 border border-border/50 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <div className={cn('w-2 h-2 rounded-full', typeColor)} />
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{node.type ?? 'unknown'}</Badge>
                        </div>
                        <p className="text-xs font-medium text-foreground">{node.label ?? ''}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{node.description ?? ''}</p>
                      </div>
                    )
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function getNodeTypeColor(type: string): string {
  const colors: Record<string, string> = {
    person: 'bg-blue-400', project: 'bg-green-400', skill: 'bg-yellow-400',
    topic: 'bg-purple-400', idea: 'bg-orange-400', commitment: 'bg-red-400',
    decision: 'bg-teal-400', reflection: 'bg-gray-400',
  }
  return colors[(type ?? '').toLowerCase()] || 'bg-gray-400'
}
