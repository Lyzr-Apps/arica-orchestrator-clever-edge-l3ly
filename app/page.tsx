'use client'

import React, { useState, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'

import Sidebar from './sections/Sidebar'
import type { ScreenId } from './sections/Sidebar'
import DashboardSection from './sections/DashboardSection'
import EmailsSection from './sections/EmailsSection'
import TasksSection from './sections/TasksSection'
import KnowledgeGraphSection from './sections/KnowledgeGraphSection'
import MorningBriefSection from './sections/MorningBriefSection'
import SettingsSection from './sections/SettingsSection'

// Agent IDs
const ORCHESTRATOR_ID = '69a29d16a96eb35aa78a9d3d'
const TASK_AGENT_ID = '69a29cb6621931a796719606'
const BRIEF_AGENT_ID = '69a29cb7b28e85b914fbfbfe'

// Types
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

interface GraphEdge {
  edge_id: string; source_node_id: string; target_node_id: string;
  relationship: string; weight: number;
  metadata: { source: string; created_at: string };
}

interface ClassificationBreakdown { needs_action: number; fyi: number; follow_up: number; low_priority: number }
interface OwnershipBreakdown { you_owe: number; they_owe: number }
interface NodeTypeCounts { person: number; project: number; skill: number; topic: number; idea: number; commitment: number; decision: number; reflection: number }
interface ProcessingSummary { total_emails_processed: number; total_tasks_extracted: number; total_graph_nodes: number; total_graph_edges: number; processing_timestamp: string }

// Sample data
const SAMPLE_EMAILS: Email[] = [
  { email_id: 'e1', thread_id: 't1', from: 'sarah.chen@acme.com', subject: 'Q1 Budget Approval Needed', date: '2026-02-28', classification: 'needs_action', confidence: 0.95, summary: ['Budget proposal for Q1 requires VP approval', 'Total requested: $2.4M across 3 departments', 'Deadline: March 3rd'], entities: { people: ['Sarah Chen', 'VP Finance'], deadlines: ['March 3rd'], commitments: ['Budget approval'], organizations: ['Acme Corp'] }, reply_required: true, reply_urgency: 'high' },
  { email_id: 'e2', thread_id: 't2', from: 'mike.ross@partner.io', subject: 'Partnership Agreement Draft v2', date: '2026-02-27', classification: 'follow_up', confidence: 0.88, summary: ['Updated partnership terms attached', 'Key changes in revenue split section', 'Legal review requested by Friday'], entities: { people: ['Mike Ross'], deadlines: ['Friday'], commitments: ['Legal review'], organizations: ['Partner.io'] }, reply_required: true, reply_urgency: 'medium' },
  { email_id: 'e3', thread_id: 't3', from: 'newsletter@techdigest.com', subject: 'Weekly AI Roundup - Feb 28', date: '2026-02-28', classification: 'fyi', confidence: 0.92, summary: ['New GPT-5 capabilities announced', 'Regulation updates from EU', 'Industry hiring trends'], entities: { people: [], deadlines: [], commitments: [], organizations: ['TechDigest'] }, reply_required: false, reply_urgency: 'none' },
  { email_id: 'e4', thread_id: 't4', from: 'jira@company.atlassian.net', subject: 'Sprint 14 Summary', date: '2026-02-27', classification: 'low_priority', confidence: 0.91, summary: ['12 stories completed', '3 carried over to Sprint 15', 'Velocity improved by 8%'], entities: { people: [], deadlines: [], commitments: [], organizations: ['Atlassian'] }, reply_required: false, reply_urgency: 'none' },
  { email_id: 'e5', thread_id: 't5', from: 'cto@company.com', subject: 'Architecture Review Meeting', date: '2026-02-28', classification: 'needs_action', confidence: 0.93, summary: ['Architecture review scheduled for Monday', 'Prepare microservices migration plan', 'Include cost analysis'], entities: { people: ['CTO'], deadlines: ['Monday'], commitments: ['Prepare migration plan'], organizations: [] }, reply_required: true, reply_urgency: 'high' },
]

const SAMPLE_TASKS: Task[] = [
  { task_id: 't1', title: 'Approve Q1 Budget Proposal', description: 'Review and approve the $2.4M Q1 budget across 3 departments', source: 'email', source_email_id: 'e1', priority_score: 92, priority_breakdown: { deadline_weight: 35, importance_weight: 40, ownership_weight: 17 }, ownership: 'you_owe', owner_name: 'You', deadline: '2026-03-03', status: 'pending', follow_up_condition: 'Budget approval signed off', created_at: '2026-02-28' },
  { task_id: 't2', title: 'Review Partnership Agreement', description: 'Legal review of updated partnership terms with Partner.io', source: 'email', source_email_id: 'e2', priority_score: 78, priority_breakdown: { deadline_weight: 30, importance_weight: 30, ownership_weight: 18 }, ownership: 'you_owe', owner_name: 'You', deadline: '2026-03-01', status: 'pending', follow_up_condition: 'Legal feedback sent to Mike', created_at: '2026-02-27' },
  { task_id: 't3', title: 'Prepare Architecture Migration Plan', description: 'Document microservices migration strategy with cost analysis', source: 'email', source_email_id: 'e5', priority_score: 85, priority_breakdown: { deadline_weight: 30, importance_weight: 35, ownership_weight: 20 }, ownership: 'you_owe', owner_name: 'You', deadline: '2026-03-03', status: 'in_progress', follow_up_condition: 'Presented at Monday review', created_at: '2026-02-28' },
  { task_id: 't4', title: 'Send Revenue Split Counter-Proposal', description: 'Respond to Partner.io with revised revenue split terms', source: 'email', source_email_id: 'e2', priority_score: 65, priority_breakdown: { deadline_weight: 20, importance_weight: 25, ownership_weight: 20 }, ownership: 'they_owe', owner_name: 'Mike Ross', deadline: '2026-03-05', status: 'pending', follow_up_condition: 'Counter-proposal received', created_at: '2026-02-27' },
  { task_id: 't5', title: 'Update Sprint 15 Backlog', description: 'Carry over 3 incomplete stories and reprioritize', source: 'manual', source_email_id: '', priority_score: 45, priority_breakdown: { deadline_weight: 15, importance_weight: 15, ownership_weight: 15 }, ownership: 'you_owe', owner_name: 'You', deadline: '2026-03-02', status: 'pending', follow_up_condition: 'Backlog groomed', created_at: '2026-02-28' },
]

const SAMPLE_NODES: GraphNode[] = [
  { node_id: 'n1', type: 'person', label: 'Sarah Chen', description: 'Finance department lead at Acme Corp', metadata: { source: 'email', created_at: '2026-02-28', confidence: 0.95 }, tags: ['finance', 'budget'] },
  { node_id: 'n2', type: 'project', label: 'Q1 Budget', description: '$2.4M budget proposal across 3 departments', metadata: { source: 'email', created_at: '2026-02-28', confidence: 0.92 }, tags: ['budget', 'q1', 'planning'] },
  { node_id: 'n3', type: 'commitment', label: 'Partnership Agreement', description: 'Revenue-sharing partnership with Partner.io', metadata: { source: 'email', created_at: '2026-02-27', confidence: 0.88 }, tags: ['partnership', 'legal'] },
  { node_id: 'n4', type: 'decision', label: 'Microservices Migration', description: 'Strategic decision to migrate to microservices architecture', metadata: { source: 'email', created_at: '2026-02-28', confidence: 0.90 }, tags: ['architecture', 'migration'] },
  { node_id: 'n5', type: 'person', label: 'Mike Ross', description: 'Business development contact at Partner.io', metadata: { source: 'email', created_at: '2026-02-27', confidence: 0.87 }, tags: ['partner', 'biz-dev'] },
  { node_id: 'n6', type: 'topic', label: 'AI Industry Trends', description: 'Weekly intelligence on AI developments and regulation', metadata: { source: 'email', created_at: '2026-02-28', confidence: 0.85 }, tags: ['ai', 'trends'] },
]

const SAMPLE_EDGES: GraphEdge[] = [
  { edge_id: 'ed1', source_node_id: 'n1', target_node_id: 'n2', relationship: 'owns', weight: 0.9, metadata: { source: 'email', created_at: '2026-02-28' } },
  { edge_id: 'ed2', source_node_id: 'n5', target_node_id: 'n3', relationship: 'proposed', weight: 0.85, metadata: { source: 'email', created_at: '2026-02-27' } },
  { edge_id: 'ed3', source_node_id: 'n4', target_node_id: 'n2', relationship: 'depends_on', weight: 0.7, metadata: { source: 'email', created_at: '2026-02-28' } },
]

const SAMPLE_BRIEF = {
  brief_date: '2026-02-28',
  generated_at: '2026-02-28T07:00:00Z',
  top_action_emails: [
    { email_id: 'e1', from: 'sarah.chen@acme.com', subject: 'Q1 Budget Approval Needed', summary: ['Budget proposal requires VP approval', 'Deadline: March 3rd'], reply_urgency: 'high' },
    { email_id: 'e5', from: 'cto@company.com', subject: 'Architecture Review Meeting', summary: ['Prepare migration plan for Monday review'], reply_urgency: 'high' },
  ],
  top_ranked_tasks: [
    { task_id: 't1', title: 'Approve Q1 Budget Proposal', priority_score: 92, ownership: 'you_owe', deadline: '2026-03-03' },
    { task_id: 't3', title: 'Prepare Architecture Migration Plan', priority_score: 85, ownership: 'you_owe', deadline: '2026-03-03' },
    { task_id: 't2', title: 'Review Partnership Agreement', priority_score: 78, ownership: 'you_owe', deadline: '2026-03-01' },
  ],
  overdue_items: [],
  follow_ups_due: [{ item_id: 'fu1', title: 'Revenue Split Counter-Proposal', follow_up_condition: 'Counter-proposal received from Mike', owner: 'Mike Ross' }],
  yesterdays_unfinished: [{ task_id: 't5', title: 'Update Sprint 15 Backlog', priority_score: 45 }],
  knowledge_insight: { insight: 'The Q1 Budget and Microservices Migration are linked -- budget approval may gate the migration timeline. Consider prioritizing budget approval first.', related_nodes: ['Q1 Budget', 'Microservices Migration'], relevance: 'high' },
  conflicts: [{ conflict_type: 'deadline_overlap', description: 'Budget approval and architecture review both due by Monday -- risk of context-switching overload.', affected_items: ['Q1 Budget Approval', 'Architecture Review'], suggested_resolution: 'Complete budget review Friday, focus on architecture over the weekend.' }],
  summary_stats: { total_action_items: 3, total_overdue: 0, total_follow_ups: 1, total_conflicts: 1 },
}

// ErrorBoundary
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<ScreenId>('dashboard')
  const [sampleMode, setSampleMode] = useState(false)

  // Orchestrator response state
  const [emails, setEmails] = useState<Email[]>([])
  const [classificationBreakdown, setClassificationBreakdown] = useState<ClassificationBreakdown | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [ownershipBreakdown, setOwnershipBreakdown] = useState<OwnershipBreakdown | null>(null)
  const [overdueCount, setOverdueCount] = useState(0)
  const [nodes, setNodes] = useState<GraphNode[]>([])
  const [edges, setEdges] = useState<GraphEdge[]>([])
  const [nodeTypeCounts, setNodeTypeCounts] = useState<NodeTypeCounts | null>(null)
  const [processingSummary, setProcessingSummary] = useState<ProcessingSummary | null>(null)
  const [lastSync, setLastSync] = useState('')

  // Morning brief state
  const [briefData, setBriefData] = useState<Record<string, unknown> | null>(null)
  const [briefError, setBriefError] = useState('')

  // Loading states
  const [isRunning, setIsRunning] = useState(false)
  const [runStep, setRunStep] = useState('')
  const [isBriefGenerating, setIsBriefGenerating] = useState(false)
  const [isAddingTask, setIsAddingTask] = useState(false)

  // Settings
  const [gmailQuery, setGmailQuery] = useState('is:unread newer_than:1d')

  // Determine which data to show
  const displayEmails = sampleMode ? SAMPLE_EMAILS : emails
  const displayTasks = sampleMode ? SAMPLE_TASKS : tasks
  const displayNodes = sampleMode ? SAMPLE_NODES : nodes
  const displayEdges = sampleMode ? SAMPLE_EDGES : edges
  const displayClassBreakdown = sampleMode ? { needs_action: 2, fyi: 1, follow_up: 1, low_priority: 1 } : classificationBreakdown
  const displayOwnerBreakdown = sampleMode ? { you_owe: 4, they_owe: 1 } : ownershipBreakdown
  const displayOverdue = sampleMode ? 0 : overdueCount
  const displayNodeTypeCounts = sampleMode ? { person: 2, project: 1, skill: 0, topic: 1, idea: 0, commitment: 1, decision: 1, reflection: 0 } : nodeTypeCounts
  const displaySummary = sampleMode ? { total_emails_processed: 5, total_tasks_extracted: 5, total_graph_nodes: 6, total_graph_edges: 3, processing_timestamp: '2026-02-28T07:44:00Z' } : processingSummary
  const displayBrief = sampleMode ? SAMPLE_BRIEF : briefData
  const displayLastSync = sampleMode ? '2026-02-28 07:44 AM' : lastSync

  // Run ARIA orchestrator
  const handleRunAria = useCallback(async () => {
    setIsRunning(true)
    setRunStep('Fetching emails...')
    try {
      setRunStep('Processing with ARIA orchestrator...')
      const message = gmailQuery ? `Process my emails. Gmail query: ${gmailQuery}` : 'Process my emails and extract tasks, classify emails, and build knowledge graph.'
      const result = await callAIAgent(message, ORCHESTRATOR_ID)
      if (result?.success) {
        const data = result?.response?.result
        // Email Intelligence
        const emailData = data?.email_intelligence
        setEmails(Array.isArray(emailData?.emails) ? emailData.emails : [])
        setClassificationBreakdown(emailData?.classification_breakdown ?? null)
        // Task Extraction
        const taskData = data?.task_extraction
        setTasks(Array.isArray(taskData?.tasks) ? taskData.tasks : [])
        setOwnershipBreakdown(taskData?.ownership_breakdown ?? null)
        setOverdueCount(taskData?.overdue_count ?? 0)
        // Knowledge Graph
        const graphData = data?.knowledge_graph
        setNodes(Array.isArray(graphData?.graph_nodes) ? graphData.graph_nodes : [])
        setEdges(Array.isArray(graphData?.graph_edges) ? graphData.graph_edges : [])
        setNodeTypeCounts(graphData?.node_type_counts ?? null)
        // Processing Summary
        setProcessingSummary(data?.processing_summary ?? null)
        const ts = data?.processing_summary?.processing_timestamp
        setLastSync(ts ? new Date(ts).toLocaleString() : new Date().toLocaleString())
        setRunStep('Complete')
      } else {
        setRunStep('Error processing')
      }
    } catch {
      setRunStep('Error - please try again')
    } finally {
      setTimeout(() => setIsRunning(false), 1000)
    }
  }, [gmailQuery])

  // Generate Morning Brief
  const handleGenerateBrief = useCallback(async () => {
    setIsBriefGenerating(true)
    setBriefError('')
    try {
      const result = await callAIAgent(
        'Generate today\'s morning briefing. Pull the latest email classifications, top ranked tasks, overdue items, follow-ups due, yesterday\'s unfinished tasks, and one knowledge graph insight. Detect any scheduling conflicts and provide suggested resolutions.',
        BRIEF_AGENT_ID
      )
      if (result?.success) {
        setBriefData(result?.response?.result as Record<string, unknown> ?? null)
      } else {
        setBriefError('Failed to generate brief')
      }
    } catch {
      setBriefError('Error generating brief - please try again')
    } finally {
      setIsBriefGenerating(false)
    }
  }, [])

  // Add manual task
  const handleAddTask = useCallback(async (title: string, description: string, deadline: string, ownership: string) => {
    setIsAddingTask(true)
    try {
      const message = `Create a new task: Title: "${title}", Description: "${description}", Deadline: "${deadline}", Ownership: "${ownership}"`
      const result = await callAIAgent(message, TASK_AGENT_ID)
      if (result?.success) {
        const newTasks = Array.isArray(result?.response?.result?.tasks) ? result.response.result.tasks : []
        if (newTasks.length > 0) {
          setTasks((prev) => [...prev, ...newTasks])
        } else {
          // Fallback: add locally
          const newTask: Task = {
            task_id: `manual_${Date.now()}`,
            title, description, source: 'manual', source_email_id: '', priority_score: 50,
            priority_breakdown: { deadline_weight: 15, importance_weight: 20, ownership_weight: 15 },
            ownership, owner_name: ownership === 'you_owe' ? 'You' : '', deadline,
            status: 'pending', follow_up_condition: '', created_at: new Date().toISOString(),
          }
          setTasks((prev) => [...prev, newTask])
        }
      }
    } catch {
      // Fallback local add
      const newTask: Task = {
        task_id: `manual_${Date.now()}`,
        title, description, source: 'manual', source_email_id: '', priority_score: 50,
        priority_breakdown: { deadline_weight: 15, importance_weight: 20, ownership_weight: 15 },
        ownership, owner_name: ownership === 'you_owe' ? 'You' : '', deadline,
        status: 'pending', follow_up_condition: '', created_at: new Date().toISOString(),
      }
      setTasks((prev) => [...prev, newTask])
    } finally {
      setIsAddingTask(false)
    }
  }, [])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex font-sans">
        <Sidebar
          activeScreen={activeScreen}
          onNavigate={setActiveScreen}
          emailCount={displayEmails.length}
          taskCount={displayTasks.length}
          overdueCount={displayOverdue}
        />

        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Top bar with sample toggle */}
          <div className="h-10 border-b border-border bg-card flex items-center justify-end px-4 shrink-0">
            <div className="flex items-center gap-2">
              <Label className="text-[11px] text-muted-foreground">Sample Data</Label>
              <Switch checked={sampleMode} onCheckedChange={setSampleMode} />
            </div>
          </div>

          {/* Screen content */}
          {activeScreen === 'dashboard' && (
            <DashboardSection
              emails={displayEmails}
              tasks={displayTasks}
              nodes={displayNodes}
              classificationBreakdown={displayClassBreakdown}
              processingSummary={displaySummary}
              overdueCount={displayOverdue}
              ownershipBreakdown={displayOwnerBreakdown}
              isRunning={isRunning}
              runStep={runStep}
              lastSync={displayLastSync}
              onRunAria={handleRunAria}
              onNavigate={(s) => setActiveScreen(s as ScreenId)}
            />
          )}

          {activeScreen === 'emails' && (
            <EmailsSection
              emails={displayEmails}
              classificationBreakdown={displayClassBreakdown}
            />
          )}

          {activeScreen === 'tasks' && (
            <TasksSection
              tasks={displayTasks}
              ownershipBreakdown={displayOwnerBreakdown}
              overdueCount={displayOverdue}
              onAddTask={handleAddTask}
              isAdding={isAddingTask}
            />
          )}

          {activeScreen === 'knowledge' && (
            <KnowledgeGraphSection
              nodes={displayNodes}
              edges={displayEdges}
              nodeTypeCounts={displayNodeTypeCounts}
            />
          )}

          {activeScreen === 'brief' && (
            <MorningBriefSection
              briefData={displayBrief as Record<string, unknown> | null}
              isGenerating={isBriefGenerating}
              onGenerate={handleGenerateBrief}
              error={briefError}
            />
          )}

          {activeScreen === 'settings' && (
            <SettingsSection
              gmailQuery={gmailQuery}
              onGmailQueryChange={setGmailQuery}
            />
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
