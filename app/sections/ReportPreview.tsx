'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { callAIAgent } from '@/lib/aiAgent'
import { FiDownload, FiLoader, FiExternalLink, FiChevronDown } from 'react-icons/fi'

const EXPORT_AGENT_ID = '69a551e44d5ec7939f23f6be'

interface ReportSection {
  heading: string
  content: string
  citations: Array<{ id: number; source: string; url: string }>
}

interface ReportSource {
  id: number
  title: string
  url: string
  type: string
}

interface ReportData {
  report_title: string
  report_type: string
  entity: string
  date_generated: string
  sections: ReportSection[]
  sources: ReportSource[]
  disclaimers: string
}

interface ReportPreviewProps {
  report: ReportData | null
  setActiveAgentId: (id: string | null) => void
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-serif font-medium text-sm mt-4 mb-1 tracking-wide">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-serif font-medium text-base mt-4 mb-1 tracking-wide">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-serif font-medium text-lg mt-5 mb-2 tracking-wide">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm font-light leading-relaxed">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm font-light leading-relaxed">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-2" />
        return <p key={i} className="text-sm font-light leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-normal">{part}</strong> : part
  )
}

export default function ReportPreview({ report, setActiveAgentId }: ReportPreviewProps) {
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')

  const handleExport = async (format: string) => {
    if (!report) return
    setExporting(true)
    setExportError('')
    setActiveAgentId(EXPORT_AGENT_ID)

    try {
      const reportContent = JSON.stringify(report)
      const message = `Export this report as ${format} format:\n\n${reportContent}`
      const result = await callAIAgent(message, EXPORT_AGENT_ID)

      if (result.success) {
        const files = Array.isArray(result?.module_outputs?.artifact_files) ? result.module_outputs.artifact_files : []
        if (files.length > 0 && files[0]?.file_url) {
          window.open(files[0].file_url, '_blank')
        } else {
          setExportError('Export completed but no file was returned.')
        }
      } else {
        setExportError(result?.error ?? 'Export failed. Please try again.')
      }
    } catch {
      setExportError('Network error during export.')
    } finally {
      setExporting(false)
      setActiveAgentId(null)
    }
  }

  if (!report) {
    return (
      <div className="h-full flex items-center justify-center p-12">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 border border-border mx-auto mb-6 flex items-center justify-center">
            <span className="font-serif text-2xl text-muted-foreground/40">R</span>
          </div>
          <h3 className="font-serif text-lg tracking-wider mb-2">No Report Generated</h3>
          <p className="text-sm text-muted-foreground font-light leading-relaxed">Configure your report parameters in the left panel and click Generate Report to begin.</p>
        </div>
      </div>
    )
  }

  const sections = Array.isArray(report?.sections) ? report.sections : []
  const sources = Array.isArray(report?.sources) ? report.sources : []

  return (
    <ScrollArea className="h-full">
      <div className="p-8 max-w-3xl mx-auto">
        <div className="flex items-start justify-between mb-8">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-normal">{report?.report_type ?? 'Report'}</Badge>
              <span className="text-xs text-muted-foreground font-light">{report?.date_generated ?? ''}</span>
            </div>
            <h1 className="font-serif text-2xl tracking-wide font-medium leading-tight">{report?.report_title ?? 'Untitled Report'}</h1>
            <p className="text-sm text-muted-foreground font-light mt-1">{report?.entity ?? ''}</p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={exporting} className="text-xs tracking-wider uppercase font-normal gap-1">
                {exporting ? <FiLoader className="animate-spin" size={12} /> : <FiDownload size={12} />}
                Export
                <FiChevronDown size={10} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport('PDF')} className="text-xs tracking-wider">PDF Document</DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport('DOCX')} className="text-xs tracking-wider">Word Document</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {exportError && (
          <div className="mb-4 p-3 border border-destructive/50 bg-destructive/5 text-destructive text-sm font-light">{exportError}</div>
        )}

        <Separator className="mb-8" />

        <TooltipProvider>
          <div className="space-y-8">
            {sections.map((section, idx) => {
              const sectionCitations = Array.isArray(section?.citations) ? section.citations : []
              return (
                <div key={idx}>
                  <h2 className="font-serif text-lg tracking-wide font-medium mb-3">{section?.heading ?? ''}</h2>
                  <div className="leading-[1.8]">
                    {renderContentWithCitations(section?.content ?? '', sectionCitations)}
                  </div>
                  {sectionCitations.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {sectionCitations.map(c => (
                        <Tooltip key={c.id}>
                          <TooltipTrigger asChild>
                            <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline">
                              [{c.id}]
                            </a>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-xs">
                            <p className="text-xs">{c.source}</p>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </TooltipProvider>

        {sources.length > 0 && (
          <>
            <Separator className="my-8" />
            <div>
              <h2 className="font-serif text-lg tracking-wide font-medium mb-4">Sources</h2>
              <div className="space-y-2">
                {sources.map(source => (
                  <div key={source.id} className="flex items-start gap-3 p-3 border border-border bg-secondary/30 text-sm">
                    <span className="text-xs text-muted-foreground font-light w-6 shrink-0">[{source.id}]</span>
                    <div className="min-w-0 flex-1">
                      <div className="font-light truncate">{source.title}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant="outline" className="text-[9px] tracking-wider uppercase">{source.type}</Badge>
                        {source.url && (
                          <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1 truncate">
                            <FiExternalLink size={10} /> {source.url.slice(0, 50)}{source.url.length > 50 ? '...' : ''}
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {report?.disclaimers && (
          <>
            <Separator className="my-8" />
            <div className="p-4 border border-border bg-muted/50">
              <h3 className="text-xs tracking-wider uppercase text-muted-foreground font-normal mb-2">Disclaimers</h3>
              <div className="text-xs text-muted-foreground font-light leading-relaxed">{renderMarkdown(report.disclaimers)}</div>
            </div>
          </>
        )}
      </div>
    </ScrollArea>
  )
}

function renderContentWithCitations(content: string, citations: Array<{ id: number; source: string; url: string }>) {
  if (!content) return null
  return (
    <div className="space-y-2">
      {content.split('\n').map((line, lineIdx) => {
        if (!line.trim()) return <div key={lineIdx} className="h-2" />
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return <li key={lineIdx} className="ml-4 list-disc text-sm font-light leading-relaxed">{renderInlineWithCitations(line.slice(2), citations)}</li>
        }
        if (/^\d+\.\s/.test(line)) {
          return <li key={lineIdx} className="ml-4 list-decimal text-sm font-light leading-relaxed">{renderInlineWithCitations(line.replace(/^\d+\.\s/, ''), citations)}</li>
        }
        return <p key={lineIdx} className="text-sm font-light leading-relaxed">{renderInlineWithCitations(line, citations)}</p>
      })}
    </div>
  )
}

function renderInlineWithCitations(text: string, citations: Array<{ id: number; source: string; url: string }>) {
  const parts = text.split(/(\[\d+\])/g)
  return parts.map((part, i) => {
    const match = part.match(/^\[(\d+)\]$/)
    if (match) {
      const citId = parseInt(match[1], 10)
      const cit = citations.find(c => c.id === citId)
      if (cit) {
        return (
          <a key={i} href={cit.url} target="_blank" rel="noopener noreferrer" className="text-primary text-[10px] align-super hover:underline cursor-pointer">[{citId}]</a>
        )
      }
      return <sup key={i} className="text-primary text-[10px]">[{citId}]</sup>
    }
    // Handle bold
    const boldParts = part.split(/\*\*(.*?)\*\*/g)
    if (boldParts.length > 1) {
      return boldParts.map((bp, j) => j % 2 === 1 ? <strong key={`${i}-${j}`} className="font-normal">{bp}</strong> : bp)
    }
    return part
  })
}
