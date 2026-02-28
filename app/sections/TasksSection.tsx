'use client'

import React, { useState, useMemo } from 'react'
import { FiPlus, FiArrowUp, FiArrowDown, FiFilter } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface Task {
  task_id: string; title: string; description: string; source: string;
  source_email_id: string; priority_score: number;
  priority_breakdown: { deadline_weight: number; importance_weight: number; ownership_weight: number };
  ownership: string; owner_name: string; deadline: string;
  status: string; follow_up_condition: string; created_at: string;
}

interface OwnershipBreakdown { you_owe: number; they_owe: number }

interface TasksProps {
  tasks: Task[]
  ownershipBreakdown: OwnershipBreakdown | null
  overdueCount: number
  onAddTask: (title: string, description: string, deadline: string, ownership: string) => void
  isAdding: boolean
}

type SortField = 'priority_score' | 'deadline' | 'ownership'

export default function TasksSection({ tasks, ownershipBreakdown, overdueCount, onAddTask, isAdding }: TasksProps) {
  const safeTasks = Array.isArray(tasks) ? tasks : []
  const [sortField, setSortField] = useState<SortField>('priority_score')
  const [sortAsc, setSortAsc] = useState(false)
  const [ownerFilter, setOwnerFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newTask, setNewTask] = useState({ title: '', description: '', deadline: '', ownership: 'you_owe' })

  const sorted = useMemo(() => {
    let result = [...safeTasks]
    if (ownerFilter !== 'all') result = result.filter((t) => t.ownership === ownerFilter)
    if (statusFilter !== 'all') result = result.filter((t) => t.status === statusFilter)
    result.sort((a, b) => {
      let cmp = 0
      if (sortField === 'priority_score') cmp = (b.priority_score ?? 0) - (a.priority_score ?? 0)
      else if (sortField === 'deadline') cmp = (a.deadline ?? '').localeCompare(b.deadline ?? '')
      else if (sortField === 'ownership') cmp = (a.ownership ?? '').localeCompare(b.ownership ?? '')
      return sortAsc ? -cmp : cmp
    })
    return result
  }, [safeTasks, sortField, sortAsc, ownerFilter, statusFilter])

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc)
    else { setSortField(field); setSortAsc(false) }
  }

  const handleAdd = () => {
    if (!newTask.title.trim()) return
    onAddTask(newTask.title, newTask.description, newTask.deadline, newTask.ownership)
    setNewTask({ title: '', description: '', deadline: '', ownership: 'you_owe' })
    setShowAddForm(false)
  }

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortAsc ? <FiArrowUp className="w-3 h-3" /> : <FiArrowDown className="w-3 h-3" />
  }

  return (
    <div className="flex-1 overflow-hidden flex flex-col p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tasks</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {safeTasks.length > 0
              ? `${safeTasks.length} tasks | You owe: ${ownershipBreakdown?.you_owe ?? 0} | They owe: ${ownershipBreakdown?.they_owe ?? 0} | Overdue: ${overdueCount}`
              : 'No tasks extracted -- run ARIA or add manually'}
          </p>
        </div>
        <Button size="sm" className="gap-1.5 h-8" onClick={() => setShowAddForm(!showAddForm)}>
          <FiPlus className="w-3.5 h-3.5" />
          Add Task
        </Button>
      </div>

      {/* Add Task Form */}
      {showAddForm && (
        <Card className="bg-card border-border mb-4">
          <CardHeader className="pb-2 pt-3 px-4">
            <CardTitle className="text-sm">New Task</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Title *</Label>
                <Input className="h-8 text-xs mt-1" placeholder="Task title" value={newTask.title} onChange={(e) => setNewTask((p) => ({ ...p, title: e.target.value }))} />
              </div>
              <div>
                <Label className="text-xs">Deadline</Label>
                <Input className="h-8 text-xs mt-1" type="date" value={newTask.deadline} onChange={(e) => setNewTask((p) => ({ ...p, deadline: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label className="text-xs">Description</Label>
              <Input className="h-8 text-xs mt-1" placeholder="Task description" value={newTask.description} onChange={(e) => setNewTask((p) => ({ ...p, description: e.target.value }))} />
            </div>
            <div className="flex items-center gap-3">
              <Select value={newTask.ownership} onValueChange={(v) => setNewTask((p) => ({ ...p, ownership: v }))}>
                <SelectTrigger className="h-8 text-xs w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="you_owe">You Owe</SelectItem>
                  <SelectItem value="they_owe">They Owe</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex-1" />
              <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowAddForm(false)}>Cancel</Button>
              <Button size="sm" className="h-7 text-xs" onClick={handleAdd} disabled={!newTask.title.trim() || isAdding}>
                {isAdding ? 'Adding...' : 'Add'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 mb-3">
        <FiFilter className="w-3.5 h-3.5 text-muted-foreground" />
        <Select value={ownerFilter} onValueChange={setOwnerFilter}>
          <SelectTrigger className="h-7 text-xs w-32">
            <SelectValue placeholder="Ownership" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Ownership</SelectItem>
            <SelectItem value="you_owe">You Owe</SelectItem>
            <SelectItem value="they_owe">They Owe</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-7 text-xs w-32">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-[11px] text-muted-foreground ml-2">{sorted.length} tasks shown</span>
      </div>

      {/* Task Table */}
      <ScrollArea className="flex-1 border border-border rounded-md">
        {sorted.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-xs text-muted-foreground">
              {safeTasks.length === 0 ? 'No tasks extracted -- run ARIA or add manually' : 'No tasks match filters'}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-[11px] h-8">Title</TableHead>
                <TableHead className="text-[11px] h-8 cursor-pointer select-none" onClick={() => handleSort('priority_score')}>
                  <span className="flex items-center gap-1">Priority <SortIcon field="priority_score" /></span>
                </TableHead>
                <TableHead className="text-[11px] h-8 cursor-pointer select-none" onClick={() => handleSort('ownership')}>
                  <span className="flex items-center gap-1">Ownership <SortIcon field="ownership" /></span>
                </TableHead>
                <TableHead className="text-[11px] h-8 cursor-pointer select-none" onClick={() => handleSort('deadline')}>
                  <span className="flex items-center gap-1">Deadline <SortIcon field="deadline" /></span>
                </TableHead>
                <TableHead className="text-[11px] h-8">Follow-up</TableHead>
                <TableHead className="text-[11px] h-8">Source</TableHead>
                <TableHead className="text-[11px] h-8">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sorted.map((task) => (
                <TableRow key={task.task_id} className="border-border">
                  <TableCell className="text-xs font-medium py-2 max-w-[200px]">
                    <p className="truncate">{task.title ?? 'Untitled'}</p>
                    {task.description && <p className="text-[10px] text-muted-foreground truncate mt-0.5">{task.description}</p>}
                  </TableCell>
                  <TableCell className="text-xs py-2">
                    <span className={cn('font-mono text-xs', (task.priority_score ?? 0) >= 80 ? 'text-destructive' : (task.priority_score ?? 0) >= 50 ? 'text-yellow-400' : 'text-muted-foreground')}>
                      {task.priority_score ?? 0}
                    </span>
                  </TableCell>
                  <TableCell className="py-2">
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0', task.ownership === 'you_owe' ? 'bg-orange-500/15 text-orange-400' : 'bg-cyan-500/15 text-cyan-400')}>
                      {task.ownership === 'you_owe' ? 'You Owe' : 'They Owe'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground py-2">{task.deadline ?? '--'}</TableCell>
                  <TableCell className="text-[11px] text-muted-foreground py-2 max-w-[140px]">
                    <p className="truncate">{task.follow_up_condition ?? '--'}</p>
                  </TableCell>
                  <TableCell className="text-[11px] text-muted-foreground py-2">{task.source ?? '--'}</TableCell>
                  <TableCell className="py-2">
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0">{task.status ?? 'pending'}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </ScrollArea>
    </div>
  )
}
