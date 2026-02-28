'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { FiClock, FiPlay, FiPause, FiRefreshCw, FiSliders } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Slider } from '@/components/ui/slider'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { listSchedules, getScheduleLogs, pauseSchedule, resumeSchedule, cronToHuman, triggerScheduleNow } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { cn } from '@/lib/utils'

const SCHEDULE_ID_INIT = '69a29cd825d4d77f732f1e29'
const BRIEF_AGENT_ID = '69a29cb7b28e85b914fbfbfe'

interface SettingsProps {
  gmailQuery: string
  onGmailQueryChange: (q: string) => void
}

export default function SettingsSection({ gmailQuery, onGmailQueryChange }: SettingsProps) {
  const [scheduleId, setScheduleId] = useState(SCHEDULE_ID_INIT)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [logs, setLogs] = useState<ExecutionLog[]>([])
  const [loadingSchedule, setLoadingSchedule] = useState(false)
  const [togglingSchedule, setTogglingSchedule] = useState(false)
  const [triggeringNow, setTriggeringNow] = useState(false)
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  // Priority weight sliders (visual only)
  const [weights, setWeights] = useState({ deadline: 40, importance: 35, ownership: 25 })

  const loadScheduleData = useCallback(async () => {
    setLoadingSchedule(true)
    setErrorMsg('')
    try {
      const res = await listSchedules({ agentId: BRIEF_AGENT_ID })
      if (res.success && Array.isArray(res.schedules) && res.schedules.length > 0) {
        const found = res.schedules.find((s) => s.id === scheduleId) || res.schedules[0]
        setSchedule(found)
        if (found.id !== scheduleId) setScheduleId(found.id)
      }
    } catch {
      setErrorMsg('Failed to load schedule')
    } finally {
      setLoadingSchedule(false)
    }
  }, [scheduleId])

  const loadLogs = useCallback(async () => {
    if (!scheduleId) return
    setLoadingLogs(true)
    try {
      const res = await getScheduleLogs(scheduleId, { limit: 10 })
      if (res.success) setLogs(Array.isArray(res.executions) ? res.executions : [])
    } catch {
      // silently fail
    } finally {
      setLoadingLogs(false)
    }
  }, [scheduleId])

  useEffect(() => {
    loadScheduleData()
    loadLogs()
  }, [loadScheduleData, loadLogs])

  const handleToggle = async () => {
    if (!scheduleId) return
    setTogglingSchedule(true)
    setStatusMsg('')
    setErrorMsg('')
    try {
      if (schedule?.is_active) {
        await pauseSchedule(scheduleId)
        setStatusMsg('Schedule paused')
      } else {
        await resumeSchedule(scheduleId)
        setStatusMsg('Schedule activated')
      }
      await loadScheduleData()
    } catch {
      setErrorMsg('Failed to toggle schedule')
    } finally {
      setTogglingSchedule(false)
    }
  }

  const handleTriggerNow = async () => {
    if (!scheduleId) return
    setTriggeringNow(true)
    setStatusMsg('')
    setErrorMsg('')
    try {
      const res = await triggerScheduleNow(scheduleId)
      if (res.success) {
        setStatusMsg('Schedule triggered successfully')
        await loadLogs()
      } else {
        setErrorMsg(res.error ?? 'Failed to trigger')
      }
    } catch {
      setErrorMsg('Failed to trigger schedule')
    } finally {
      setTriggeringNow(false)
    }
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-6">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-foreground">Settings</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Configure ARIA preferences and manage schedules</p>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-4 pr-2 max-w-3xl">
          {/* Schedule Management */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FiClock className="w-4 h-4" /> Morning Brief Schedule
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-4">
              {statusMsg && <p className="text-xs text-green-400 px-3 py-1.5 rounded-md bg-green-500/10 border border-green-500/20">{statusMsg}</p>}
              {errorMsg && <p className="text-xs text-destructive px-3 py-1.5 rounded-md bg-destructive/10 border border-destructive/20">{errorMsg}</p>}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Status</p>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2 h-2 rounded-full', schedule?.is_active ? 'bg-green-400' : 'bg-muted-foreground')} />
                    <span className="text-xs text-foreground">{schedule?.is_active ? 'Active' : 'Paused'}</span>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Schedule</p>
                  <p className="text-xs text-foreground">{schedule?.cron_expression ? cronToHuman(schedule.cron_expression) : 'Loading...'}</p>
                  <p className="text-[10px] text-muted-foreground font-mono">{schedule?.cron_expression ?? ''}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Next Run</p>
                  <p className="text-xs text-foreground">{schedule?.next_run_time ?? 'N/A'}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Last Run</p>
                  <p className="text-xs text-foreground">{schedule?.last_run_at ?? 'Never'}</p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 flex-1">
                  <Switch
                    checked={schedule?.is_active ?? false}
                    onCheckedChange={handleToggle}
                    disabled={togglingSchedule || loadingSchedule}
                  />
                  <Label className="text-xs">
                    {schedule?.is_active ? 'Schedule Active' : 'Activate Schedule'}
                  </Label>
                  {togglingSchedule && <span className="w-3 h-3 border-2 border-accent border-t-transparent rounded-full animate-spin" />}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1.5"
                  onClick={handleTriggerNow}
                  disabled={triggeringNow}
                >
                  {triggeringNow ? (
                    <span className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <FiPlay className="w-3 h-3" />
                  )}
                  Trigger Now
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1.5"
                  onClick={() => { loadScheduleData(); loadLogs() }}
                  disabled={loadingSchedule}
                >
                  <FiRefreshCw className={cn('w-3 h-3', loadingSchedule && 'animate-spin')} />
                  Refresh
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Execution Logs */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium">Execution History</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              {loadingLogs ? (
                <div className="py-4 text-center"><span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin inline-block" /></div>
              ) : logs.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">No execution logs yet</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="text-[11px] h-8">Time</TableHead>
                      <TableHead className="text-[11px] h-8">Status</TableHead>
                      <TableHead className="text-[11px] h-8">Attempt</TableHead>
                      <TableHead className="text-[11px] h-8">Error</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((log) => (
                      <TableRow key={log.id} className="border-border">
                        <TableCell className="text-[11px] py-1.5">{log.executed_at ?? ''}</TableCell>
                        <TableCell className="py-1.5">
                          <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', log.success ? 'text-green-400 border-green-500/20' : 'text-destructive border-destructive/20')}>
                            {log.success ? 'Success' : 'Failed'}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-[11px] text-muted-foreground py-1.5">{log.attempt ?? 1}/{log.max_attempts ?? 3}</TableCell>
                        <TableCell className="text-[11px] text-destructive py-1.5 max-w-[200px] truncate">{log.error_message ?? '--'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Gmail Query */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium">Gmail Configuration</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-3">
              <div>
                <Label className="text-xs">Gmail Query Filter</Label>
                <Input
                  className="h-8 text-xs mt-1"
                  placeholder="is:unread newer_than:1d"
                  value={gmailQuery}
                  onChange={(e) => onGmailQueryChange(e.target.value)}
                />
                <p className="text-[10px] text-muted-foreground mt-1">Filter which emails ARIA processes. Uses Gmail search syntax.</p>
              </div>
            </CardContent>
          </Card>

          {/* Priority Weights */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FiSliders className="w-4 h-4" /> Priority Scoring Weights
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4 space-y-4">
              <WeightSlider label="Deadline Weight" value={weights.deadline} onChange={(v) => setWeights((p) => ({ ...p, deadline: v }))} />
              <WeightSlider label="Importance Weight" value={weights.importance} onChange={(v) => setWeights((p) => ({ ...p, importance: v }))} />
              <WeightSlider label="Ownership Weight" value={weights.ownership} onChange={(v) => setWeights((p) => ({ ...p, ownership: v }))} />
              <p className="text-[10px] text-muted-foreground">Total: {weights.deadline + weights.importance + weights.ownership}% (visual preference only)</p>
            </CardContent>
          </Card>

          {/* Agent Info */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-4 px-4">
              <CardTitle className="text-sm font-medium">Agent Status</CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-4">
              <div className="space-y-2">
                {[
                  { name: 'ARIA Orchestrator', id: '69a29d16a96eb35aa78a9d3d', role: 'Manager - coordinates all sub-agents' },
                  { name: 'Email Intelligence', id: '69a29cf2d6637621a357358d', role: 'Classifies and analyzes emails' },
                  { name: 'Task Extraction', id: '69a29cb6621931a796719606', role: 'Extracts and prioritizes tasks' },
                  { name: 'Knowledge Structuring', id: '69a29cb7621931a796719608', role: 'Builds knowledge graph' },
                  { name: 'Morning Brief', id: '69a29cb7b28e85b914fbfbfe', role: 'Generates daily briefings' },
                ].map((agent) => (
                  <div key={agent.id} className="flex items-center justify-between py-1.5">
                    <div>
                      <p className="text-xs text-foreground font-medium">{agent.name}</p>
                      <p className="text-[10px] text-muted-foreground">{agent.role}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-green-400 border-green-500/20">Ready</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  )
}

function WeightSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <Label className="text-xs">{label}</Label>
        <span className="text-xs font-mono text-muted-foreground">{value}%</span>
      </div>
      <Slider value={[value]} onValueChange={(v) => onChange(v[0] ?? value)} min={0} max={100} step={5} className="w-full" />
    </div>
  )
}
