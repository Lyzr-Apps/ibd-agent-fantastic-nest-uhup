'use client'

import React from 'react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { FiActivity } from 'react-icons/fi'

interface LogEntry {
  step: number
  agent: string
  action: string
  timestamp: string
  status: string
  details: string
}

interface ActivityLogProps {
  activityLog: LogEntry[]
}

function getStatusColor(status: string): string {
  const s = (status ?? '').toLowerCase()
  if (s === 'completed' || s === 'success') return 'bg-green-100 text-green-800 border-green-200'
  if (s === 'in_progress' || s === 'processing') return 'bg-amber-100 text-amber-800 border-amber-200'
  if (s === 'failed' || s === 'error') return 'bg-red-100 text-red-800 border-red-200'
  return 'bg-secondary text-secondary-foreground'
}

export default function ActivityLog({ activityLog }: ActivityLogProps) {
  const entries = Array.isArray(activityLog) ? activityLog : []

  if (entries.length === 0) return null

  return (
    <Accordion type="single" collapsible className="border border-border">
      <AccordionItem value="activity-log" className="border-0">
        <AccordionTrigger className="px-4 py-3 hover:no-underline">
          <div className="flex items-center gap-2 text-xs tracking-wider uppercase text-muted-foreground font-normal">
            <FiActivity size={14} />
            Activity Log
            <Badge variant="outline" className="text-[10px] ml-1">{entries.length} steps</Badge>
          </div>
        </AccordionTrigger>
        <AccordionContent className="px-4 pb-4">
          <div className="space-y-2">
            {entries.map((entry, idx) => (
              <div key={idx} className="flex items-start gap-3 p-3 border border-border bg-secondary/20 text-sm">
                <div className="w-6 h-6 border border-border flex items-center justify-center text-[10px] text-muted-foreground shrink-0 mt-0.5">
                  {entry?.step ?? idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant="outline" className="text-[10px] tracking-wider uppercase font-normal">{entry?.agent ?? 'Unknown'}</Badge>
                    <span className={`inline-flex items-center px-1.5 py-0.5 text-[10px] border ${getStatusColor(entry?.status ?? '')}`}>
                      {entry?.status ?? 'unknown'}
                    </span>
                  </div>
                  <p className="font-light text-sm">{entry?.action ?? ''}</p>
                  {entry?.details && (
                    <p className="text-xs text-muted-foreground font-light mt-1">{entry.details}</p>
                  )}
                  {entry?.timestamp && (
                    <p className="text-[10px] text-muted-foreground/60 mt-1">{entry.timestamp}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )
}
