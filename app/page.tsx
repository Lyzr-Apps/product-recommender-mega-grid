'use client'

import { useState, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Send, RotateCcw, Upload, X, Loader2, ShoppingBag, Sparkles, TrendingUp, HelpCircle, Star } from 'lucide-react'

const AGENT_ID = '698e4b94ab34a3b4f4a80522'
const RAG_ID = '698e4b7af5641c2d3c482f1b'

const THEME_VARS = {
  '--background': '160 35% 96%',
  '--foreground': '160 35% 8%',
  '--card': '160 30% 99%',
  '--card-foreground': '160 35% 8%',
  '--popover': '160 30% 99%',
  '--popover-foreground': '160 35% 8%',
  '--primary': '160 85% 35%',
  '--primary-foreground': '0 0% 100%',
  '--secondary': '160 30% 93%',
  '--secondary-foreground': '160 35% 12%',
  '--accent': '45 95% 50%',
  '--accent-foreground': '160 35% 8%',
  '--destructive': '0 84% 60%',
  '--destructive-foreground': '0 0% 98%',
  '--muted': '160 25% 90%',
  '--muted-foreground': '160 25% 40%',
  '--border': '160 28% 88%',
  '--input': '160 25% 85%',
  '--ring': '160 85% 35%',
  '--radius': '0.875rem',
} as React.CSSProperties

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  data?: ProductRecommendationResponse
  timestamp: Date
}

interface ProductRecommendationResponse {
  message?: string
  recommendations?: Array<{
    product_name?: string
    product_id?: string
    description?: string
    key_features?: string[]
    price?: string
    why_recommended?: string
    rating?: string
  }>
  comparison?: string
  next_questions?: string[]
  purchasing_guidance?: string
}

interface Document {
  id: string
  name: string
  status: string
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function ProductCard({ product, onTellMeMore }: { product: any; onTellMeMore: () => void }) {
  const features = Array.isArray(product?.key_features) ? product.key_features.slice(0, 3) : []

  return (
    <Card className="bg-white/60 backdrop-blur-md border-white/30 shadow-lg hover:shadow-xl transition-all duration-300">
      <CardContent className="p-4 space-y-3">
        <div className="w-full h-40 bg-gradient-to-br from-primary/10 to-primary/5 rounded-lg flex items-center justify-center">
          <ShoppingBag className="w-16 h-16 text-primary/30" />
        </div>

        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-base text-foreground">{product?.product_name ?? 'Product'}</h3>
            {product?.rating && (
              <Badge variant="secondary" className="flex items-center gap-1 shrink-0">
                <Star className="w-3 h-3 fill-accent text-accent" />
                <span className="text-xs">{product.rating}</span>
              </Badge>
            )}
          </div>

          {product?.price && (
            <p className="text-xl font-bold text-primary">{product.price}</p>
          )}

          {features.length > 0 && (
            <ul className="space-y-1">
              {features.map((feature: string, idx: number) => (
                <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1">
                  <span className="text-primary mt-0.5">•</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          )}

          {product?.why_recommended && (
            <p className="text-xs text-muted-foreground italic bg-secondary/50 p-2 rounded">
              {product.why_recommended}
            </p>
          )}

          <Button
            onClick={onTellMeMore}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
            size="sm"
          >
            Tell me more
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-3 bg-white/60 backdrop-blur-md border border-white/30 rounded-2xl rounded-tl-none shadow-md w-fit">
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
      <div className="w-2 h-2 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

function WelcomeMessage({ onSuggestionClick }: { onSuggestionClick: (text: string) => void }) {
  const suggestions = [
    { text: 'Show me bestsellers', icon: TrendingUp },
    { text: 'I need help choosing', icon: HelpCircle },
    { text: "What's new?", icon: Sparkles },
  ]

  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-primary to-primary/70 rounded-full shadow-lg">
          <ShoppingBag className="w-8 h-8 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Welcome to Product Assistant</h2>
        <p className="text-muted-foreground max-w-md">
          I'm here to help you discover the perfect products for your needs. Ask me anything or try one of these:
        </p>
      </div>

      <div className="flex flex-wrap gap-3 justify-center max-w-lg">
        {suggestions.map((suggestion, idx) => {
          const Icon = suggestion.icon
          return (
            <Button
              key={idx}
              variant="outline"
              onClick={() => onSuggestionClick(suggestion.text)}
              className="bg-white/60 backdrop-blur-md border-white/40 hover:bg-primary/10 hover:border-primary/30 transition-all"
            >
              <Icon className="w-4 h-4 mr-2" />
              {suggestion.text}
            </Button>
          )
        })}
      </div>
    </div>
  )
}

function KnowledgeBaseSection() {
  const [documents, setDocuments] = useState<Document[]>([])
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  async function loadDocuments() {
    setLoading(true)
    try {
      const docs = await getDocuments(RAG_ID)
      if (Array.isArray(docs)) {
        setDocuments(docs.map((d: any) => ({
          id: d?.id ?? '',
          name: d?.name ?? 'Unnamed',
          status: d?.status ?? 'unknown'
        })))
      }
    } catch (error) {
      console.error('Error loading documents:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setUploading(true)
    try {
      await uploadAndTrainDocument(RAG_ID, file)
      await loadDocuments()
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch (error) {
      console.error('Upload error:', error)
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(docId: string) {
    try {
      await deleteDocuments(RAG_ID, [docId])
      await loadDocuments()
    } catch (error) {
      console.error('Delete error:', error)
    }
  }

  return (
    <Card className="bg-white/40 backdrop-blur-md border-white/30 shadow-lg">
      <CardHeader>
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Upload className="w-4 h-4" />
          Product Catalog
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.csv,.txt,.json"
            onChange={handleFileUpload}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload">
            <Button
              asChild
              size="sm"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={uploading}
            >
              <span>
                {uploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload Document
                  </>
                )}
              </span>
            </Button>
          </label>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-5 h-5 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {documents.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-2">No documents uploaded yet</p>
            ) : (
              documents.map((doc) => (
                <div key={doc.id} className="flex items-center justify-between gap-2 bg-secondary/30 p-2 rounded text-xs">
                  <span className="truncate flex-1">{doc.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(doc.id)}
                    className="h-6 w-6 p-0"
                  >
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              ))
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sampleData, setSampleData] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`
    }
  }, [input])

  useEffect(() => {
    if (sampleData && messages.length === 0) {
      const sampleMessages: Message[] = [
        {
          id: '1',
          role: 'user',
          content: 'I need a laptop for video editing',
          timestamp: new Date(Date.now() - 300000)
        },
        {
          id: '2',
          role: 'agent',
          content: '',
          data: {
            message: "Great! I'd be happy to help you find the perfect laptop for video editing. Based on your needs, I've found some excellent options with powerful processors and dedicated graphics.",
            recommendations: [
              {
                product_name: 'ProEdit Max 15',
                product_id: 'PE-MAX-15',
                description: 'Professional-grade laptop designed for creative professionals',
                key_features: [
                  'Intel i9 processor with 32GB RAM',
                  'NVIDIA RTX 4070 graphics card',
                  '4K OLED display with 100% Adobe RGB',
                  '2TB NVMe SSD storage'
                ],
                price: '$2,499',
                why_recommended: 'Perfect for 4K video editing with its powerful GPU and color-accurate display',
                rating: '4.8'
              },
              {
                product_name: 'Creator Studio Pro',
                product_id: 'CSP-2024',
                description: 'Balanced performance and portability for content creators',
                key_features: [
                  'AMD Ryzen 9 with 16GB RAM',
                  'RTX 4060 dedicated graphics',
                  '2.8K display with 90Hz refresh',
                  '1TB SSD + SD card reader'
                ],
                price: '$1,799',
                why_recommended: 'Great value with solid performance for 1080p and 2K editing workflows',
                rating: '4.6'
              }
            ],
            comparison: 'The ProEdit Max offers more power and a better display, ideal for professional 4K work. The Creator Studio Pro provides excellent value for most video editing tasks at a lower price point.',
            next_questions: [
              'What resolution will you be editing?',
              'Do you need portability or desk setup?',
              'What software will you use?'
            ],
            purchasing_guidance: 'Consider your typical project resolution and whether you need the extra power for 4K workflows or if 1080p/2K performance is sufficient.'
          },
          timestamp: new Date(Date.now() - 240000)
        },
        {
          id: '3',
          role: 'user',
          content: 'Tell me more about the ProEdit Max',
          timestamp: new Date(Date.now() - 180000)
        },
        {
          id: '4',
          role: 'agent',
          content: '',
          data: {
            message: "The ProEdit Max 15 is our premium choice for professional video editors. It features a stunning 4K OLED display with 100% Adobe RGB coverage, ensuring your colors are accurate from editing to export.",
            recommendations: [
              {
                product_name: 'ProEdit Max 15',
                product_id: 'PE-MAX-15',
                description: 'Professional-grade laptop designed for creative professionals with industry-leading specs',
                key_features: [
                  'Intel i9-13900HX processor (24 cores)',
                  '32GB DDR5 RAM (expandable to 64GB)',
                  'NVIDIA RTX 4070 8GB graphics',
                  '15.6" 4K OLED touchscreen',
                  '2TB Gen 4 NVMe SSD',
                  'Thunderbolt 4 connectivity',
                  'Advanced cooling system'
                ],
                price: '$2,499',
                why_recommended: 'Industry-standard performance for professional video editing, 3D rendering, and color grading work',
                rating: '4.8'
              }
            ],
            comparison: '',
            next_questions: [
              'Would you like to see accessories?',
              'Do you need financing options?',
              'Compare with other brands?'
            ],
            purchasing_guidance: 'This laptop includes a 3-year warranty and free video editing software bundle worth $500. In stock with 2-day shipping available.'
          },
          timestamp: new Date(Date.now() - 120000)
        }
      ]
      setMessages(sampleMessages)
    } else if (!sampleData) {
      setMessages([])
    }
  }, [sampleData])

  async function handleSend(text?: string) {
    const messageText = text ?? input.trim()
    if (!messageText || loading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const result = await callAIAgent(messageText, AGENT_ID)

      if (result?.success) {
        const agentData = result?.response?.result

        const agentMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: agentData?.message ?? '',
          data: {
            message: agentData?.message,
            recommendations: Array.isArray(agentData?.recommendations) ? agentData.recommendations : [],
            comparison: agentData?.comparison,
            next_questions: Array.isArray(agentData?.next_questions) ? agentData.next_questions : [],
            purchasing_guidance: agentData?.purchasing_guidance
          },
          timestamp: new Date()
        }

        setMessages(prev => [...prev, agentMessage])
      } else {
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'agent',
          content: 'I apologize, but I encountered an error. Please try again.',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, errorMessage])
      }
    } catch (error) {
      console.error('Agent error:', error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: 'I apologize, but I encountered an error. Please try again.',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
    }
  }

  function handleReset() {
    setMessages([])
    setInput('')
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div style={THEME_VARS} className="min-h-screen bg-gradient-to-br from-[hsl(160,40%,94%)] via-[hsl(180,35%,93%)] to-[hsl(140,40%,94%)]">
      <div className="h-screen flex flex-col">
        {/* Header */}
        <header className="bg-white/40 backdrop-blur-lg border-b border-white/30 shadow-md px-6 py-4 shrink-0">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary/70 rounded-full flex items-center justify-center shadow-lg">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-foreground">Product Assistant</h1>
                <p className="text-xs text-muted-foreground">Personalized recommendations</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Sample Data</span>
                <button
                  onClick={() => setSampleData(!sampleData)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    sampleData ? 'bg-primary' : 'bg-input'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      sampleData ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleReset}
                className="bg-white/60 backdrop-blur-md border-white/40 hover:bg-destructive/10 hover:border-destructive/30"
              >
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <div className="flex-1 overflow-hidden flex gap-4 p-4 max-w-7xl mx-auto w-full">
          {/* Chat Area */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto mb-4 space-y-4 px-2">
              {messages.length === 0 && !loading && !sampleData && (
                <WelcomeMessage onSuggestionClick={handleSend} />
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {message.role === 'user' ? (
                    <div className="max-w-md">
                      <div className="bg-primary text-primary-foreground px-4 py-3 rounded-2xl rounded-tr-none shadow-lg">
                        <p className="text-sm">{message.content}</p>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1 text-right">
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  ) : (
                    <div className="max-w-3xl space-y-3">
                      {message.data?.message && (
                        <div className="bg-white/60 backdrop-blur-md border border-white/30 px-4 py-3 rounded-2xl rounded-tl-none shadow-md">
                          {renderMarkdown(message.data.message)}
                        </div>
                      )}

                      {Array.isArray(message.data?.recommendations) && message.data.recommendations.length > 0 && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {message.data.recommendations.map((product, idx) => (
                            <ProductCard
                              key={idx}
                              product={product}
                              onTellMeMore={() => handleSend(`Tell me more about ${product?.product_name ?? 'this product'}`)}
                            />
                          ))}
                        </div>
                      )}

                      {message.data?.comparison && (
                        <Card className="bg-secondary/50 backdrop-blur-md border-white/30">
                          <CardContent className="p-3">
                            <p className="text-xs font-semibold text-secondary-foreground mb-1">Comparison</p>
                            <p className="text-xs text-muted-foreground">{message.data.comparison}</p>
                          </CardContent>
                        </Card>
                      )}

                      {message.data?.purchasing_guidance && (
                        <Card className="bg-accent/10 backdrop-blur-md border-accent/30">
                          <CardContent className="p-3">
                            <p className="text-xs font-semibold text-accent-foreground mb-1">Purchasing Guidance</p>
                            <p className="text-xs text-muted-foreground">{message.data.purchasing_guidance}</p>
                          </CardContent>
                        </Card>
                      )}

                      {Array.isArray(message.data?.next_questions) && message.data.next_questions.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {message.data.next_questions.map((question, idx) => (
                            <Button
                              key={idx}
                              variant="outline"
                              size="sm"
                              onClick={() => handleSend(question)}
                              className="text-xs bg-white/60 backdrop-blur-md border-white/40 hover:bg-primary/10 hover:border-primary/30"
                            >
                              {question}
                            </Button>
                          ))}
                        </div>
                      )}

                      <p className="text-xs text-muted-foreground">
                        {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <TypingIndicator />
                </div>
              )}
            </div>

            {/* Input Bar */}
            <div className="shrink-0 bg-white/40 backdrop-blur-lg border border-white/30 rounded-2xl shadow-lg p-3">
              <div className="flex items-end gap-3">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about products, compare options, or get recommendations..."
                  rows={1}
                  className="flex-1 resize-none bg-transparent border-none outline-none text-sm text-foreground placeholder:text-muted-foreground min-h-[40px] max-h-[120px]"
                  disabled={loading}
                />
                <Button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  size="sm"
                  className="bg-primary hover:bg-primary/90 text-primary-foreground shrink-0"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
              {input.length > 200 && (
                <p className="text-xs text-muted-foreground mt-2">
                  {input.length} characters (soft limit: 200)
                </p>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="w-80 shrink-0 space-y-4">
            <KnowledgeBaseSection />

            <Card className="bg-white/40 backdrop-blur-md border-white/30 shadow-lg">
              <CardHeader>
                <CardTitle className="text-sm font-semibold">Agent Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-start gap-3 p-2 rounded bg-secondary/30">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${loading ? 'bg-accent animate-pulse' : 'bg-primary'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground">Product Recommendation Agent</p>
                    <p className="text-xs text-muted-foreground">Personalized product discovery</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {loading ? 'Processing...' : 'Ready'}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
