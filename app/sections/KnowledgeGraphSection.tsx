'use client'

import React, { useState, useMemo } from 'react'
import { FiSearch, FiX } from 'react-icons/fi'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'

interface GraphNode {
  node_id: string; type: string; label: string; description: string;
  metadata: { source: string; created_at: string; confidence: number };
  tags: string[];
}

interface GraphEdge {
  edge_id: string; source_node_id: string; target_node_id: string;
  relationship: string; weight: number;
  metadata: { source: string; created_at: string };
}

interface NodeTypeCounts {
  person: number; project: number; skill: number; topic: number;
  idea: number; commitment: number; decision: number; reflection: number;
}

interface KnowledgeGraphProps {
  nodes: GraphNode[]
  edges: GraphEdge[]
  nodeTypeCounts: NodeTypeCounts | null
}

const NODE_TYPES = ['person', 'project', 'skill', 'topic', 'idea', 'commitment', 'decision', 'reflection']

const typeColors: Record<string, { bg: string; dot: string; text: string }> = {
  person: { bg: 'bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-400', text: 'text-blue-400' },
  project: { bg: 'bg-green-500/10 border-green-500/20', dot: 'bg-green-400', text: 'text-green-400' },
  skill: { bg: 'bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-400', text: 'text-yellow-400' },
  topic: { bg: 'bg-purple-500/10 border-purple-500/20', dot: 'bg-purple-400', text: 'text-purple-400' },
  idea: { bg: 'bg-orange-500/10 border-orange-500/20', dot: 'bg-orange-400', text: 'text-orange-400' },
  commitment: { bg: 'bg-red-500/10 border-red-500/20', dot: 'bg-red-400', text: 'text-red-400' },
  decision: { bg: 'bg-teal-500/10 border-teal-500/20', dot: 'bg-teal-400', text: 'text-teal-400' },
  reflection: { bg: 'bg-gray-500/10 border-gray-500/20', dot: 'bg-gray-400', text: 'text-gray-400' },
}

function getTypeStyle(type: string) {
  return typeColors[(type ?? '').toLowerCase()] || typeColors.reflection
}

export default function KnowledgeGraphSection({ nodes, edges, nodeTypeCounts }: KnowledgeGraphProps) {
  const safeNodes = Array.isArray(nodes) ? nodes : []
  const safeEdges = Array.isArray(edges) ? edges : []
  const [search, setSearch] = useState('')
  const [activeTypes, setActiveTypes] = useState<Set<string>>(new Set(NODE_TYPES))
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)

  const toggleType = (type: string) => {
    setActiveTypes((prev) => {
      const next = new Set(prev)
      if (next.has(type)) next.delete(type)
      else next.add(type)
      return next
    })
  }

  const filtered = useMemo(() => {
    return safeNodes.filter((n) => {
      if (!activeTypes.has((n.type ?? '').toLowerCase())) return false
      if (search && !(n.label ?? '').toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [safeNodes, activeTypes, search])

  const selectedNode = safeNodes.find((n) => n.node_id === selectedNodeId) || null
  const connectedEdges = selectedNode
    ? safeEdges.filter((e) => e.source_node_id === selectedNode.node_id || e.target_node_id === selectedNode.node_id)
    : []

  return (
    <div className="flex-1 overflow-hidden flex p-6 gap-4">
      {/* Sidebar filter */}
      <div className="w-52 shrink-0 flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Knowledge Graph</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{safeNodes.length} nodes, {safeEdges.length} edges</p>
        </div>

        <div className="relative">
          <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input placeholder="Search nodes..." value={search} onChange={(e) => setSearch(e.target.value)} className="h-8 text-xs pl-8" />
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] text-muted-foreground uppercase tracking-wider">Node Types</p>
          {NODE_TYPES.map((type) => {
            const style = getTypeStyle(type)
            const count = nodeTypeCounts?.[type as keyof NodeTypeCounts] ?? 0
            return (
              <label key={type} className="flex items-center gap-2 cursor-pointer py-0.5">
                <Checkbox
                  checked={activeTypes.has(type)}
                  onCheckedChange={() => toggleType(type)}
                  className="h-3.5 w-3.5"
                />
                <div className={cn('w-2 h-2 rounded-full', style.dot)} />
                <span className="text-xs text-foreground capitalize flex-1">{type}</span>
                <span className="text-[10px] text-muted-foreground">{count}</span>
              </label>
            )
          })}
        </div>

        {/* Selected node detail */}
        {selectedNode && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2 pt-3 px-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-medium">Node Detail</CardTitle>
                <button onClick={() => setSelectedNodeId(null)}><FiX className="w-3.5 h-3.5 text-muted-foreground hover:text-foreground" /></button>
              </div>
            </CardHeader>
            <CardContent className="px-3 pb-3 space-y-2">
              <div className="flex items-center gap-1.5">
                <div className={cn('w-2 h-2 rounded-full', getTypeStyle(selectedNode.type).dot)} />
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 capitalize">{selectedNode.type ?? 'unknown'}</Badge>
              </div>
              <p className="text-xs font-medium text-foreground">{selectedNode.label ?? ''}</p>
              <p className="text-[11px] text-muted-foreground">{selectedNode.description ?? ''}</p>
              {Array.isArray(selectedNode.tags) && selectedNode.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selectedNode.tags.map((t, i) => <Badge key={i} variant="secondary" className="text-[10px] px-1.5 py-0">{t}</Badge>)}
                </div>
              )}
              <Separator />
              <p className="text-[10px] text-muted-foreground">Source: {selectedNode.metadata?.source ?? 'N/A'}</p>
              <p className="text-[10px] text-muted-foreground">Confidence: {Math.round((selectedNode.metadata?.confidence ?? 0) * 100)}%</p>
              {connectedEdges.length > 0 && (
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wider mb-1">Connections</p>
                  {connectedEdges.map((edge) => {
                    const otherNodeId = edge.source_node_id === selectedNode.node_id ? edge.target_node_id : edge.source_node_id
                    const otherNode = safeNodes.find((n) => n.node_id === otherNodeId)
                    return (
                      <div key={edge.edge_id} className="text-[11px] text-foreground py-0.5">
                        <span className="text-muted-foreground">{edge.relationship ?? 'related'}</span> {otherNode?.label ?? otherNodeId}
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Node grid */}
      <ScrollArea className="flex-1">
        {filtered.length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <p className="text-xs text-muted-foreground">
              {safeNodes.length === 0 ? 'Knowledge graph is empty -- run ARIA to populate' : 'No nodes match filters'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pr-2">
            {filtered.map((node) => {
              const style = getTypeStyle(node.type)
              const isSelected = selectedNodeId === node.node_id
              return (
                <button
                  key={node.node_id}
                  onClick={() => setSelectedNodeId(node.node_id)}
                  className={cn(
                    'text-left p-3 rounded-md border transition-all',
                    style.bg,
                    isSelected ? 'ring-1 ring-accent' : 'hover:border-accent/40'
                  )}
                >
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <div className={cn('w-2 h-2 rounded-full', style.dot)} />
                    <Badge variant="outline" className={cn('text-[10px] px-1.5 py-0 capitalize', style.text)}>{node.type ?? 'unknown'}</Badge>
                  </div>
                  <p className="text-xs font-medium text-foreground mb-1">{node.label ?? ''}</p>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{node.description ?? ''}</p>
                  {Array.isArray(node.tags) && node.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {node.tags.slice(0, 3).map((t, i) => <Badge key={i} variant="secondary" className="text-[9px] px-1 py-0">{t}</Badge>)}
                    </div>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
