'use client'

import React, { useState } from 'react'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiSearch, FiFileText, FiTrash2 } from 'react-icons/fi'

interface HistoryReport {
  id: string
  report_title: string
  report_type: string
  entity: string
  date_generated: string
  report: any
  activityLog: any[]
}

interface ReportHistoryProps {
  history: HistoryReport[]
  onLoadReport: (item: HistoryReport) => void
  onDeleteReport: (id: string) => void
}

export default function ReportHistory({ history, onLoadReport, onDeleteReport }: ReportHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState<string>('all')

  const filteredHistory = (Array.isArray(history) ? history : []).filter(item => {
    const matchesSearch = !searchTerm.trim() ||
      (item?.report_title ?? '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item?.entity ?? '').toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'all' || (item?.report_type ?? '') === filterType
    return matchesSearch && matchesType
  })

  const reportTypes = ['all', 'company_profile', 'industry_overview', 'research_summary']

  return (
    <div className="h-full flex flex-col">
      <div className="p-6 border-b border-border">
        <h2 className="font-serif text-xl tracking-wider font-medium mb-4">Report History</h2>

        <div className="flex gap-3 mb-4">
          <div className="relative flex-1">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={14} />
            <Input
              placeholder="Search reports..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 text-sm font-light border-border"
            />
          </div>
        </div>

        <div className="flex gap-1 flex-wrap">
          {reportTypes.map(type => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 text-[10px] tracking-wider uppercase border transition-all duration-200 ${filterType === type ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent text-muted-foreground border-border hover:border-primary/40'}`}
            >
              {type === 'all' ? 'All' : type.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6">
          {filteredHistory.length === 0 ? (
            <div className="text-center py-12">
              <FiFileText className="mx-auto mb-3 text-muted-foreground/40" size={32} />
              <p className="text-sm text-muted-foreground font-light">
                {(Array.isArray(history) ? history : []).length === 0
                  ? 'No reports generated yet. Create your first report to see it here.'
                  : 'No reports match your search criteria.'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredHistory.map(item => (
                <div
                  key={item.id}
                  className="border border-border p-4 hover:border-primary/40 transition-all duration-200 cursor-pointer group"
                  onClick={() => onLoadReport(item)}
                >
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant="outline" className="text-[9px] tracking-wider uppercase font-normal shrink-0">
                          {(item?.report_type ?? '').replace(/_/g, ' ')}
                        </Badge>
                        <span className="text-[10px] text-muted-foreground font-light">{item?.date_generated ?? ''}</span>
                      </div>
                      <h3 className="font-serif text-sm font-medium tracking-wide truncate">{item?.report_title ?? 'Untitled'}</h3>
                      <p className="text-xs text-muted-foreground font-light mt-0.5">{item?.entity ?? ''}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0 ml-2"
                      onClick={(e) => {
                        e.stopPropagation()
                        onDeleteReport(item.id)
                      }}
                    >
                      <FiTrash2 size={12} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
