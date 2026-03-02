'use client'

import React, { useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { uploadAndTrainDocument, deleteDocuments, validateFile } from '@/lib/ragKnowledgeBase'
import { FiUploadCloud, FiFile, FiX, FiLoader } from 'react-icons/fi'

const RAG_ID = '69a5519cf572c99c0ffc06e5'

interface UploadedDoc {
  name: string
  status: 'uploading' | 'ready' | 'error'
  error?: string
}

interface ReportBuilderProps {
  reportType: string
  setReportType: (v: string) => void
  entity: string
  setEntity: (v: string) => void
  focusAngle: string
  setFocusAngle: (v: string) => void
  uploadedDocs: UploadedDoc[]
  setUploadedDocs: React.Dispatch<React.SetStateAction<UploadedDoc[]>>
  onGenerate: () => void
  isGenerating: boolean
  generationStep: string
  error: string
}

export default function ReportBuilder({
  reportType,
  setReportType,
  entity,
  setEntity,
  focusAngle,
  setFocusAngle,
  uploadedDocs,
  setUploadedDocs,
  onGenerate,
  isGenerating,
  generationStep,
  error,
}: ReportBuilderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleFileUpload = useCallback(async (files: FileList | null) => {
    if (!files) return
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const validation = validateFile(file)
      if (!validation.valid) {
        setUploadedDocs(prev => [...prev, { name: file.name, status: 'error', error: validation.error }])
        continue
      }
      setUploadedDocs(prev => [...prev, { name: file.name, status: 'uploading' }])
      try {
        const result = await uploadAndTrainDocument(RAG_ID, file)
        if (result.success) {
          setUploadedDocs(prev =>
            prev.map(d => d.name === file.name && d.status === 'uploading' ? { ...d, status: 'ready' } : d)
          )
        } else {
          setUploadedDocs(prev =>
            prev.map(d => d.name === file.name && d.status === 'uploading' ? { ...d, status: 'error', error: result.error ?? 'Upload failed' } : d)
          )
        }
      } catch {
        setUploadedDocs(prev =>
          prev.map(d => d.name === file.name && d.status === 'uploading' ? { ...d, status: 'error', error: 'Network error' } : d)
        )
      }
    }
  }, [setUploadedDocs])

  const handleRemoveDoc = useCallback(async (docName: string) => {
    try {
      await deleteDocuments(RAG_ID, [docName])
    } catch {
      // Ignore delete errors
    }
    setUploadedDocs(prev => prev.filter(d => d.name !== docName))
  }, [setUploadedDocs])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    handleFileUpload(e.dataTransfer.files)
  }, [handleFileUpload])

  const reportTypes = [
    { value: 'company_profile', label: 'Company Profile', desc: 'Comprehensive company analysis' },
    { value: 'industry_overview', label: 'Industry Overview', desc: 'Sector-wide research summary' },
    { value: 'research_summary', label: 'Research Summary', desc: 'Focused research brief' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-serif text-xl tracking-wider font-medium mb-1">Report Parameters</h2>
        <p className="text-sm text-muted-foreground font-light leading-relaxed">Configure your IBD research report below.</p>
      </div>

      <div className="space-y-5">
        <div>
          <Label className="text-xs tracking-wider uppercase text-muted-foreground font-normal mb-3 block">Report Type</Label>
          <RadioGroup value={reportType} onValueChange={setReportType} className="space-y-2">
            {reportTypes.map(rt => (
              <label
                key={rt.value}
                className={`flex items-start gap-3 p-3 border cursor-pointer transition-all duration-200 ${reportType === rt.value ? 'border-primary bg-secondary/50' : 'border-border hover:border-primary/40'}`}
              >
                <RadioGroupItem value={rt.value} className="mt-0.5" />
                <div>
                  <div className="text-sm font-normal">{rt.label}</div>
                  <div className="text-xs text-muted-foreground font-light">{rt.desc}</div>
                </div>
              </label>
            ))}
          </RadioGroup>
        </div>

        <Separator />

        <div>
          <Label htmlFor="entity" className="text-xs tracking-wider uppercase text-muted-foreground font-normal mb-2 block">Entity</Label>
          <Input
            id="entity"
            placeholder="Enter company name, ticker, or industry"
            value={entity}
            onChange={(e) => setEntity(e.target.value)}
            className="border-border bg-background font-light text-sm"
          />
        </div>

        <div>
          <Label htmlFor="focus" className="text-xs tracking-wider uppercase text-muted-foreground font-normal mb-2 block">Focus Angle (Optional)</Label>
          <Input
            id="focus"
            placeholder="e.g., earnings preview, competitive landscape"
            value={focusAngle}
            onChange={(e) => setFocusAngle(e.target.value)}
            className="border-border bg-background font-light text-sm"
          />
        </div>

        <Separator />

        <div>
          <Label className="text-xs tracking-wider uppercase text-muted-foreground font-normal mb-2 block">Document Upload</Label>
          <div
            className={`border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-200 ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40 bg-secondary/30'}`}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <FiUploadCloud className="mx-auto mb-2 text-muted-foreground" size={24} />
            <p className="text-sm text-muted-foreground font-light">Drop files here or click to browse</p>
            <p className="text-xs text-muted-foreground/60 mt-1">PDF, DOCX, TXT supported</p>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              multiple
              className="hidden"
              onChange={(e) => handleFileUpload(e.target.files)}
            />
          </div>

          {uploadedDocs.length > 0 && (
            <div className="mt-3 space-y-2">
              {uploadedDocs.map((doc, idx) => (
                <div key={`${doc.name}-${idx}`} className="flex items-center justify-between p-2 border border-border bg-card text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <FiFile className="shrink-0 text-muted-foreground" size={14} />
                    <span className="truncate font-light">{doc.name}</span>
                    {doc.status === 'uploading' && <FiLoader className="animate-spin text-primary shrink-0" size={14} />}
                    {doc.status === 'ready' && <Badge variant="secondary" className="text-[10px] shrink-0">Ready</Badge>}
                    {doc.status === 'error' && <Badge variant="destructive" className="text-[10px] shrink-0">Error</Badge>}
                  </div>
                  <button onClick={() => handleRemoveDoc(doc.name)} className="text-muted-foreground hover:text-foreground ml-2 shrink-0">
                    <FiX size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 border border-destructive/50 bg-destructive/5 text-destructive text-sm font-light">
            {error}
          </div>
        )}

        <Button
          onClick={onGenerate}
          disabled={isGenerating || !entity.trim()}
          className="w-full uppercase tracking-wider text-xs font-normal h-11 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-200"
        >
          {isGenerating ? (
            <span className="flex items-center gap-2">
              <FiLoader className="animate-spin" size={14} />
              {generationStep}
            </span>
          ) : (
            'Generate Report'
          )}
        </Button>
      </div>
    </div>
  )
}
