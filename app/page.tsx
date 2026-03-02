'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { FiFileText, FiClock, FiActivity } from 'react-icons/fi'
import ReportBuilder from './sections/ReportBuilder'
import ReportPreview from './sections/ReportPreview'
import ActivityLog from './sections/ActivityLog'
import ReportHistory from './sections/ReportHistory'

const ORCHESTRATOR_ID = '69a551e3cbef6f6e657b7eaa'

const THEME_VARS = {
  '--background': '0 0% 99%',
  '--foreground': '30 5% 15%',
  '--card': '0 0% 100%',
  '--card-foreground': '30 5% 15%',
  '--primary': '40 30% 45%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '30 10% 95%',
  '--secondary-foreground': '30 5% 20%',
  '--accent': '40 40% 50%',
  '--accent-foreground': '0 0% 100%',
  '--muted': '30 8% 92%',
  '--muted-foreground': '30 5% 50%',
  '--border': '30 10% 88%',
  '--input': '30 8% 82%',
  '--ring': '40 30% 45%',
} as React.CSSProperties

interface UploadedDoc {
  name: string
  status: 'uploading' | 'ready' | 'error'
  error?: string
}

interface ReportData {
  report_title: string
  report_type: string
  entity: string
  date_generated: string
  sections: Array<{ heading: string; content: string; citations: Array<{ id: number; source: string; url: string }> }>
  sources: Array<{ id: number; title: string; url: string; type: string }>
  disclaimers: string
}

interface LogEntry {
  step: number
  agent: string
  action: string
  timestamp: string
  status: string
  details: string
}

interface HistoryReport {
  id: string
  report_title: string
  report_type: string
  entity: string
  date_generated: string
  report: ReportData
  activityLog: LogEntry[]
}

const AGENTS = [
  { id: '69a551e3cbef6f6e657b7eaa', name: 'Report Orchestrator', purpose: 'Coordinates research and report generation' },
  { id: '69a551c5f41c3f4d3b56f0c7', name: 'Web Research Agent', purpose: 'Web search via Perplexity sonar-pro' },
  { id: '69a551c5f769d78fca6eb19c', name: 'Document Retrieval Agent', purpose: 'RAG knowledge base retrieval' },
  { id: '69a551c51d8d00f520b68c4c', name: 'Report Writer Agent', purpose: 'Synthesizes findings into structured reports' },
  { id: '69a551e44d5ec7939f23f6be', name: 'Report Export Agent', purpose: 'PDF/DOCX document export' },
]

const SAMPLE_REPORT: ReportData = {
  report_title: 'NVIDIA Corporation (NVDA) — Company Profile',
  report_type: 'company_profile',
  entity: 'NVIDIA Corporation',
  date_generated: '2025-03-01',
  sections: [
    { heading: 'Executive Summary', content: 'NVIDIA Corporation is a global leader in GPU-accelerated computing, powering breakthroughs in AI, data center infrastructure, and autonomous vehicles. The company reported record revenue of $60.9 billion in FY2024, representing a 126% year-over-year increase driven by unprecedented demand for its data center products [1].', citations: [{ id: 1, source: 'NVIDIA FY2024 Annual Report', url: 'https://investor.nvidia.com' }] },
    { heading: 'Business Overview', content: 'NVIDIA operates through two primary segments:\n\n- **Compute & Networking** — Data center GPUs (H100, A100), networking solutions (Mellanox), and automotive platforms\n- **Graphics** — GeForce gaming GPUs, professional visualization (Quadro), and Omniverse platform\n\nThe data center segment has become the dominant revenue driver, accounting for approximately 78% of total revenue in Q4 FY2024 [2].', citations: [{ id: 2, source: 'NVIDIA Q4 FY2024 Earnings Release', url: 'https://nvidia.com/earnings' }] },
    { heading: 'Competitive Landscape', content: 'NVIDIA maintains a dominant position in the AI accelerator market with an estimated 80%+ market share. Key competitors include:\n\n1. AMD with its MI300X GPU targeting data center workloads\n2. Intel with Gaudi accelerators\n3. Custom silicon from cloud providers (Google TPUs, Amazon Trainium)\n\nNVIDIA\'s CUDA software ecosystem and developer mindshare provide a significant moat [3].', citations: [{ id: 3, source: 'Mercury Research GPU Market Report', url: 'https://mercuryresearch.com' }] },
  ],
  sources: [
    { id: 1, title: 'NVIDIA FY2024 Annual Report', url: 'https://investor.nvidia.com', type: 'SEC Filing' },
    { id: 2, title: 'NVIDIA Q4 FY2024 Earnings Release', url: 'https://nvidia.com/earnings', type: 'Press Release' },
    { id: 3, title: 'Mercury Research GPU Market Report', url: 'https://mercuryresearch.com', type: 'Industry Report' },
  ],
  disclaimers: 'This report is for informational purposes only and does not constitute investment advice. Data sourced from publicly available information and may not reflect the most current figures. Past performance is not indicative of future results.',
}

const SAMPLE_LOG: LogEntry[] = [
  { step: 1, agent: 'Report Orchestrator', action: 'Initiated company profile generation', timestamp: '2025-03-01T10:00:00Z', status: 'completed', details: 'Parsing request for NVIDIA Corporation' },
  { step: 2, agent: 'Web Research Agent', action: 'Conducting web research', timestamp: '2025-03-01T10:00:05Z', status: 'completed', details: 'Found 12 relevant sources' },
  { step: 3, agent: 'Document Retrieval Agent', action: 'Retrieving uploaded documents', timestamp: '2025-03-01T10:00:15Z', status: 'completed', details: 'Searched 3 documents, extracted 5 passages' },
  { step: 4, agent: 'Report Writer Agent', action: 'Generating report', timestamp: '2025-03-01T10:00:30Z', status: 'completed', details: 'Synthesized 3 sections with inline citations' },
]

function parseAgentResponse(result: any) {
  try {
    let data = result?.response?.result
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data)
      } catch {
        const jsonMatch = data.match(/```json\n?([\s\S]*?)\n?```/)
        if (jsonMatch) {
          data = JSON.parse(jsonMatch[1])
        }
      }
    }
    return data
  } catch {
    return null
  }
}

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
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function Page() {
  const [activeView, setActiveView] = useState<'builder' | 'history'>('builder')
  const [sampleData, setSampleData] = useState(false)

  const [reportType, setReportType] = useState('company_profile')
  const [entity, setEntity] = useState('')
  const [focusAngle, setFocusAngle] = useState('')
  const [uploadedDocs, setUploadedDocs] = useState<UploadedDoc[]>([])

  const [report, setReport] = useState<ReportData | null>(null)
  const [activityLog, setActivityLog] = useState<LogEntry[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationStep, setGenerationStep] = useState('')
  const [error, setError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [history, setHistory] = useState<HistoryReport[]>([])

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ibd_report_history')
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) setHistory(parsed)
      }
    } catch { /* ignore */ }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem('ibd_report_history', JSON.stringify(history))
    } catch { /* ignore */ }
  }, [history])

  useEffect(() => {
    if (sampleData) {
      setReport(SAMPLE_REPORT)
      setActivityLog(SAMPLE_LOG)
      setEntity('NVIDIA Corporation')
      setFocusAngle('AI accelerator market position')
    } else {
      setReport(null)
      setActivityLog([])
      setEntity('')
      setFocusAngle('')
    }
  }, [sampleData])

  const handleGenerate = useCallback(async () => {
    if (!entity.trim()) {
      setError('Please enter a company name, ticker, or industry.')
      return
    }
    setError('')
    setIsGenerating(true)
    setReport(null)
    setActivityLog([])
    setActiveAgentId(ORCHESTRATOR_ID)

    const steps = ['Researching...', 'Retrieving documents...', 'Writing report...']
    let stepIdx = 0
    setGenerationStep(steps[0])
    const stepInterval = setInterval(() => {
      stepIdx = Math.min(stepIdx + 1, steps.length - 1)
      setGenerationStep(steps[stepIdx])
    }, 8000)

    try {
      const hasUploadedDocs = uploadedDocs.some(d => d.status === 'ready')
      const typeLabel = reportType.replace(/_/g, ' ')
      const message = `Generate a ${typeLabel} report for ${entity}.${focusAngle ? ` Focus: ${focusAngle}.` : ''}${hasUploadedDocs ? ' Uploaded documents are available in the knowledge base for retrieval.' : ''}`

      const result = await callAIAgent(message, ORCHESTRATOR_ID)
      clearInterval(stepInterval)

      if (result.success) {
        const data = parseAgentResponse(result)
        if (data) {
          const reportData = data?.report ?? data
          const log = Array.isArray(data?.activity_log) ? data.activity_log : []
          setReport(reportData)
          setActivityLog(log)

          const historyEntry: HistoryReport = {
            id: `report-${Date.now()}`,
            report_title: reportData?.report_title ?? `${typeLabel} - ${entity}`,
            report_type: reportData?.report_type ?? reportType,
            entity: reportData?.entity ?? entity,
            date_generated: reportData?.date_generated ?? new Date().toISOString().split('T')[0],
            report: reportData,
            activityLog: log,
          }
          setHistory(prev => [historyEntry, ...prev])
        } else {
          setError('Failed to parse the report response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Report generation failed. Please try again.')
      }
    } catch {
      clearInterval(stepInterval)
      setError('Network error. Please check your connection and try again.')
    } finally {
      setIsGenerating(false)
      setGenerationStep('')
      setActiveAgentId(null)
    }
  }, [entity, focusAngle, reportType, uploadedDocs])

  const handleLoadReport = useCallback((item: HistoryReport) => {
    setReport(item.report)
    setActivityLog(Array.isArray(item.activityLog) ? item.activityLog : [])
    setActiveView('builder')
  }, [])

  const handleDeleteReport = useCallback((id: string) => {
    setHistory(prev => prev.filter(h => h.id !== id))
  }, [])

  return (
    <ErrorBoundary>
      <div style={THEME_VARS} className="min-h-screen bg-background text-foreground">
        <div className="flex h-screen">
          {/* Sidebar */}
          <div className="w-56 border-r border-border bg-secondary/30 flex flex-col shrink-0">
            <div className="p-5 border-b border-border">
              <h1 className="font-serif text-base tracking-wider font-medium">IBD Research</h1>
              <p className="text-[10px] tracking-wider uppercase text-muted-foreground mt-0.5">Report Generator</p>
            </div>

            <nav className="p-3 space-y-1 flex-1">
              <button onClick={() => setActiveView('builder')} className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs tracking-wider transition-all duration-200 ${activeView === 'builder' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
                <FiFileText size={14} />
                <span className="uppercase">Report Builder</span>
              </button>
              <button onClick={() => setActiveView('history')} className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs tracking-wider transition-all duration-200 ${activeView === 'history' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
                <FiClock size={14} />
                <span className="uppercase">Report History</span>
                {history.length > 0 && <Badge variant="outline" className="ml-auto text-[9px]">{history.length}</Badge>}
              </button>
            </nav>

            <div className="p-4 border-t border-border">
              <div className="flex items-center justify-between">
                <Label htmlFor="sample-toggle" className="text-[10px] tracking-wider uppercase text-muted-foreground">Sample Data</Label>
                <Switch id="sample-toggle" checked={sampleData} onCheckedChange={setSampleData} />
              </div>
            </div>

            <div className="p-4 border-t border-border">
              <div className="flex items-center gap-1.5 mb-2">
                <FiActivity size={10} className="text-muted-foreground" />
                <span className="text-[10px] tracking-wider uppercase text-muted-foreground">Agents</span>
              </div>
              <div className="space-y-1.5">
                {AGENTS.map(agent => (
                  <div key={agent.id} className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-border'}`} />
                    <span className="text-[10px] text-muted-foreground font-light truncate" title={agent.purpose}>{agent.name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          {activeView === 'builder' ? (
            <div className="flex-1 flex min-w-0">
              <div className="w-[380px] shrink-0 border-r border-border">
                <ScrollArea className="h-screen">
                  <div className="p-6">
                    <ReportBuilder
                      reportType={reportType}
                      setReportType={setReportType}
                      entity={entity}
                      setEntity={setEntity}
                      focusAngle={focusAngle}
                      setFocusAngle={setFocusAngle}
                      uploadedDocs={uploadedDocs}
                      setUploadedDocs={setUploadedDocs}
                      onGenerate={handleGenerate}
                      isGenerating={isGenerating}
                      generationStep={generationStep}
                      error={error}
                    />
                  </div>
                </ScrollArea>
              </div>

              <div className="flex-1 flex flex-col min-w-0">
                <div className="flex-1 min-h-0">
                  <ReportPreview report={report} setActiveAgentId={setActiveAgentId} />
                </div>
                {activityLog.length > 0 && (
                  <div className="border-t border-border p-4 shrink-0">
                    <ActivityLog activityLog={activityLog} />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 min-w-0">
              <ReportHistory history={history} onLoadReport={handleLoadReport} onDeleteReport={handleDeleteReport} />
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
