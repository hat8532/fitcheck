import { useEffect, useMemo, useState } from 'react'

const JOB_PRESETS = [
  {
    label: '백엔드',
    resume: '3년차 백엔드 개발자입니다. Java, Spring Boot, MySQL 경험이 있고 REST API 설계 및 개발을 담당했습니다. AWS EC2/RDS 운영 경험도 있습니다.',
    jd: '백엔드 개발자를 채용합니다. Java 또는 Kotlin, Spring Boot 필수 경험자를 찾습니다. Docker, Kubernetes 경험 우대. MSA 설계 경험자 우대합니다. 지원 마감: 채용시 마감.',
  },
  {
    label: '프론트엔드',
    resume: '4년차 프론트엔드 개발자입니다. React, TypeScript로 SPA를 다수 구축했고, 상태관리(Redux/Zustand)와 성능 최적화 경험이 있습니다.',
    jd: '프론트엔드 개발자를 채용합니다. React, TypeScript 3년 이상 필수. Next.js 경험 우대. 디자인 시스템 구축 경험자 우대합니다.',
  },
  {
    label: '데이터/AI',
    resume: '2년차 데이터 분석가입니다. Python, SQL로 데이터 파이프라인을 구축했고, scikit-learn 기반 예측 모델링 프로젝트를 진행했습니다.',
    jd: '데이터 사이언티스트를 채용합니다. Python, SQL 필수. 머신러닝 모델링 경험 우대. LLM/생성형 AI 프로젝트 경험자 우대합니다.',
  },
  {
    label: '기획/PM',
    resume: '3년차 서비스 기획자입니다. 신규 서비스 기획부터 출시까지 리드했고, 데이터 기반 의사결정과 유관부서 협업 경험이 풍부합니다.',
    jd: '프로덕트 매니저를 채용합니다. 서비스 기획/운영 경험 2년 이상 필수. SQL 활용 데이터 분석 가능자 우대. 스타트업 경험자 우대합니다.',
  },
  {
    label: '마케팅',
    resume: '3년차 퍼포먼스 마케터입니다. 메타·구글 광고 운영으로 월 광고비 5천만 원을 관리했고, GA4 기반 전환 분석과 A/B 테스트로 CAC를 25% 낮춘 경험이 있습니다.',
    jd: '그로스 마케터를 채용합니다. 퍼포먼스 광고 운영 경험 2년 이상 필수. GA4, GTM 활용 가능자 우대. CRM/리텐션 마케팅 경험자 우대합니다.',
  },
  {
    label: '디자인',
    resume: '4년차 프로덕트 디자이너입니다. Figma로 모바일 앱 UI/UX를 설계했고, 사용자 인터뷰와 사용성 테스트를 통해 온보딩 이탈률을 개선했습니다. 디자인 시스템 구축에 참여했습니다.',
    jd: '프로덕트 디자이너를 채용합니다. Figma 능숙자, UX 리서치 경험 필수. 디자인 시스템 운영 경험 우대. 개발자와 협업해 구현까지 리드할 수 있는 분을 찾습니다.',
  },
  {
    label: '영업',
    resume: '5년차 B2B 영업 담당자입니다. SaaS 솔루션 신규 고객을 발굴해 연 매출 12억 원을 달성했고, 인바운드 리드 관리와 계약 협상을 주도했습니다.',
    jd: 'B2B 세일즈 매니저를 채용합니다. 기업 대상 영업 경험 3년 이상 필수. CRM 활용 및 파이프라인 관리 가능자 우대. IT/SaaS 영업 경험자 우대합니다.',
  },
]

const ANALYSIS_OPTIONS = [
  { key: 'matchRate', label: '필수/우대 역량 매칭률 계산' },
  { key: 'infoGap', label: 'Information Gap(누락/미표기 정보) 감지' },
  { key: 'deadline', label: '마감 D-day 기반 우선순위 산출' },
  { key: 'keywords', label: '맞춤형 자소서 키워드 추출' },
]

const RESULT_TABS = [
  { key: 'summary', label: '종합 매칭 요약' },
  { key: 'matrix', label: '항목별 상세 분석' },
  { key: 'action', label: 'Action Plan & Gap' },
  { key: 'tips', label: '면접/자소서 팁' },
  { key: 'compare', label: '공고 비교' },
]

const HERO_CHIPS = ['평균 5~15초', '최대 8개 항목 분석', 'Gemini 기반', '무료']

const STEPS = [
  { title: '입력', desc: '이력서와 공고를 붙여넣기' },
  { title: 'AI 분석', desc: '적합도·갭·키워드 계산' },
  { title: '리포트', desc: '복사·PDF·링크로 공유' },
]

const FEATURES = [
  { title: '항목별 Fit & Gap', desc: '7~8개 항목으로 세분화', bar: 'bg-blue-500' },
  { title: 'Action Plan', desc: '부족 역량 보완 가이드', bar: 'bg-amber-500' },
  { title: '자소서 키워드', desc: '공고 맞춤 키워드 추출', bar: 'bg-violet-500' },
  { title: '예상 면접 질문', desc: '답변 팁까지 함께', bar: 'bg-emerald-500' },
]

const SAMPLE_RESULT = {
  matchScore: 78,
  categoryScores: [
    { category: '필수 기술 스택', score: 95, comment: 'Java, Spring Boot 등 필수 요건을 충족합니다.' },
    { category: '우대 기술 스택', score: 45, comment: 'Docker, Kubernetes 실무 경험이 이력서에 드러나지 않습니다.' },
    { category: '아키텍처 및 설계', score: 70, comment: 'REST API 설계 경험은 탄탄하나 MSA 경험 서술이 부족합니다.' },
    { category: '인프라 및 클라우드', score: 85, comment: 'AWS EC2/RDS 운영 경험을 보유하고 있습니다.' },
    { category: '경력 및 연차', score: 82, comment: '3년차로 즉시 실무 투입이 가능한 연차입니다.' },
    { category: '협업 및 커뮤니케이션', score: 65, comment: '협업 도구와 프로세스 경험이 명시되지 않았습니다.' },
    { category: '문제해결 및 성능 최적화', score: 60, comment: '대용량 트래픽·DB 튜닝 경험 서술이 필요합니다.' },
  ],
  matchedSkills: ['Java', 'Spring Boot', 'MySQL', 'REST API 설계', 'AWS EC2/RDS'],
  missingSkills: [
    { skill: 'Docker & Kubernetes', suggestion: '개인 프로젝트를 컨테이너화하고 배포해본 경험을 이력서에 추가하세요.' },
    { skill: 'MSA 설계', suggestion: '모놀리식에서 서비스 분리 시 고려할 점(API Gateway, 분산 트랜잭션)을 정리해 어필하세요.' },
    { skill: 'Kotlin', suggestion: 'Java 경험을 바탕으로 Kotlin 학습 사이드 프로젝트를 진행해보세요.' },
  ],
  informationGaps: ['총 경력 연차 및 프로젝트별 역할 미기재', '팀 협업 도구(Git, Jira 등) 사용 경험 불명확'],
  applicationDeadline: '',
  coverLetterKeywords: ['Spring Boot 기반 백엔드', 'REST API 설계 경험', 'AWS 인프라 운영', '컨테이너 학습 의지', '안정적인 DB 설계'],
  interviewQuestions: [
    { question: 'AWS EC2/RDS 운영 중 겪은 장애와 해결 과정을 설명해주세요.', tip: 'STAR 기법으로 상황-행동-결과를 구체적인 수치와 함께 말하세요.' },
    { question: 'Docker/Kubernetes 경험이 없다면 어떻게 보완하고 계신가요?', tip: '학습 중인 내용과 적용 계획을 솔직하게 제시하세요.' },
    { question: '모놀리식과 MSA의 차이와 트레이드오프를 설명해주세요.', tip: '서비스 분리 기준과 데이터 일관성 이슈를 함께 언급하세요.' },
  ],
  summary:
    'Java와 Spring Boot 중심의 3년차 백엔드 개발자로 필수 요건을 안정적으로 충족합니다. 다만 Docker, Kubernetes, MSA 등 우대 사항 경험이 이력서에 드러나지 않아, 학습 의지와 대체 경험을 자소서에서 보완하면 경쟁력이 높아집니다.',
}

function scoreTier(score) {
  if (score >= 80) return { label: '서류 통과 유력', badge: 'bg-emerald-50 text-emerald-600' }
  if (score >= 60) return { label: '지원해볼 만함', badge: 'bg-amber-50 text-amber-600' }
  return { label: '보완 후 지원 추천', badge: 'bg-rose-50 text-rose-600' }
}

function formatDate(date) {
  const d = new Date(date)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function parseDDay(deadlineText) {
  if (!deadlineText) return null
  const match = deadlineText.match(/(\d{4})[-.](\d{1,2})[-.](\d{1,2})/)
  if (!match) return null
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24))
  return diffDays
}

const CLIENT_ID_KEY = 'fitcheck.clientId'

function getClientId() {
  try {
    let id = localStorage.getItem(CLIENT_ID_KEY)
    if (!id) {
      id =
        globalThis.crypto?.randomUUID?.() ??
        Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('')
      localStorage.setItem(CLIENT_ID_KEY, id)
    }
    return id
  } catch {
    return 'session-' + Math.random().toString(16).slice(2).padEnd(16, '0')
  }
}

function cleanTitle(title) {
  return (title || '').replace(/^\s*(미기재|미상|알 수 없음|불명|N\/A)?\s*[-–—]\s*/i, '').trim()
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function fileStamp() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

function safeFileName(name) {
  return (name || '').replace(/[\\/:*?"<>|]/g, '').trim().slice(0, 40)
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`
}

function comparisonsToCsv(items) {
  const ranked = [...items].sort((a, b) => b.result.matchScore - a.result.matchScore)
  const header = ['순위', '공고', '적합도(%)', '마감', '직무 역량', '경력·연차', '도메인', '협업', '성장 가능성', '일치 역량', '부족 역량', '총평']
  const rows = ranked.map((it, i) => [
    i + 1,
    it.title,
    it.result.matchScore,
    deadlineLabel(it.result),
    ...['skillFit', 'experienceFit', 'domainFit', 'collaborationFit', 'growthFit'].map((k) => it.result.standardScores?.[k] ?? ''),
    it.result.matchedSkills.join(' / '),
    it.result.missingSkills.map((g) => g.skill).join(' / '),
    it.result.summary,
  ])
  return '﻿' + [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
}

function resultToMarkdown(result) {
  const lines = [
    `# FitCheck 분석 리포트${cleanTitle(result.postingTitle) ? ` - ${cleanTitle(result.postingTitle)}` : ''}`,
    ``,
    `**Fit Score:** ${result.matchScore}% (${scoreTier(result.matchScore).label})`,
    ``,
    `## 총평`,
    result.summary,
    ``,
    `## 항목별 상세 분석`,
    ...result.categoryScores.map((c) => `- **${c.category}** ${c.score}% — ${c.comment}`),
    ``,
    `## 일치하는 역량`,
    result.matchedSkills.map((s) => `\`${s}\``).join(' '),
    ``,
    `## 보완 필요 역량`,
    ...result.missingSkills.map((g) => `- **${g.skill}**: ${g.suggestion}`),
    ``,
    `## 자소서 추천 키워드`,
    result.coverLetterKeywords.map((k) => `\`${k}\``).join(' '),
    ``,
    `## 예상 면접 질문`,
    ...result.interviewQuestions.map((q) => `- **Q. ${q.question}**\n  - ${q.tip}`),
    ``,
    `> AI가 생성한 참고용 분석이에요. 100% 정확하지 않을 수 있으니 참고로만 활용해 주세요.`,
  ]
  return lines.join('\n')
}

async function readJson(res) {
  const text = await res.text()
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return {}
  }
}

async function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // execCommand 폴백으로 진행
    }
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  document.body.removeChild(ta)
  return ok
}

const STORAGE_KEY = 'fitcheck.comparisons.v1'
const MAX_COMPARISONS = 10

function loadComparisons() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function deadlineLabel(result) {
  const d = parseDDay(result.applicationDeadline)
  if (d !== null) return d >= 0 ? `D-${d}` : '마감'
  return result.applicationDeadline || '-'
}

const STANDARD_DIMS = [
  { key: 'skillFit', label: '직무 역량' },
  { key: 'experienceFit', label: '경력·연차' },
  { key: 'domainFit', label: '도메인' },
  { key: 'collaborationFit', label: '협업' },
  { key: 'growthFit', label: '성장 가능성' },
]

const SERIES_COLORS = ['#3182F6', '#10B981', '#F59E0B', '#8B5CF6', '#EF4444', '#14B8A6', '#EC4899', '#64748B', '#84CC16', '#F97316']

const SORT_MODES = [
  { key: 'score', label: '적합도 높은 순' },
  { key: 'deadline', label: '마감 임박 순' },
  { key: 'gaps', label: '부족 역량 적은 순' },
]

function heatClass(v) {
  if (v >= 80) return 'bg-emerald-100 text-emerald-800'
  if (v >= 60) return 'bg-blue-50 text-blue-700'
  if (v >= 40) return 'bg-amber-50 text-amber-700'
  return 'bg-rose-50 text-rose-700'
}

function normalizeName(name) {
  return name.toLowerCase().replace(/\s+/g, '')
}

function commonNames(items, pick) {
  const counts = new Map()
  items.forEach((it) => {
    const seen = new Set()
    pick(it.result).forEach((name) => {
      const key = normalizeName(name)
      if (seen.has(key)) return
      seen.add(key)
      const prev = counts.get(key) || { name, count: 0 }
      counts.set(key, { name: prev.name, count: prev.count + 1 })
    })
  })
  return [...counts.values()].filter((c) => c.count >= 2).sort((a, b) => b.count - a.count)
}

function RadarChart({ series }) {
  const size = 280
  const c = size / 2
  const r = 92
  const n = STANDARD_DIMS.length
  const point = (i, v) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n
    const rr = r * (v / 100)
    return [c + rr * Math.cos(a), c + rr * Math.sin(a)]
  }
  const ring = (v) => STANDARD_DIMS.map((_, i) => point(i, v).join(',')).join(' ')

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[300px] mx-auto">
      {[25, 50, 75, 100].map((v) => (
        <polygon key={v} points={ring(v)} fill="none" stroke="#E2E8F0" strokeWidth="1" />
      ))}
      {STANDARD_DIMS.map((d, i) => {
        const [x, y] = point(i, 100)
        const [lx, ly] = point(i, 118)
        return (
          <g key={d.key}>
            <line x1={c} y1={c} x2={x} y2={y} stroke="#E2E8F0" strokeWidth="1" />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize="10" fill="#64748B">
              {d.label}
            </text>
          </g>
        )
      })}
      {series.map((s) => (
        <polygon
          key={s.key}
          points={STANDARD_DIMS.map((d, i) => point(i, s.scores[d.key]).join(',')).join(' ')}
          fill={s.color}
          fillOpacity="0.1"
          stroke={s.color}
          strokeWidth="2"
        />
      ))}
    </svg>
  )
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-[#F9FAFB] rounded-2xl p-4 border border-slate-100">
      <p className="text-xs text-slate-400 font-semibold">{label}</p>
      <p className="text-lg font-extrabold text-slate-900 mt-1 leading-tight break-keep">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5 break-keep">{sub}</p>}
    </div>
  )
}

function ComparePanel({ items, onOpen, onRemove, onClear }) {
  const [sortMode, setSortMode] = useState('score')

  if (items.length === 0) {
    return (
      <div className="min-h-[320px] flex flex-col items-center justify-center text-center gap-2">
        <p className="font-bold text-slate-900">아직 비교할 공고가 없어요</p>
        <span className="text-sm text-slate-400 max-w-xs">
          공고를 하나씩 분석하면 여기에 쌓여서 한눈에 비교할 수 있어요.
        </span>
      </div>
    )
  }

  const left = (it) => parseDDay(it.result.applicationDeadline)
  const expired = (it) => left(it) !== null && left(it) < 0
  const soon = (it) => left(it) !== null && left(it) >= 0 && left(it) <= 7

  const byScore = [...items].sort((a, b) => b.result.matchScore - a.result.matchScore)
  const rankOf = new Map(byScore.map((it, i) => [it.key, i + 1]))
  const active = byScore.filter((it) => !expired(it))
  const best = (active.length ? active : byScore)[0]

  const sorted = [...items].sort((a, b) => {
    if (sortMode === 'deadline') {
      const rank = (it) => (left(it) === null ? 1e6 : expired(it) ? 1e7 : left(it))
      return rank(a) - rank(b) || b.result.matchScore - a.result.matchScore
    }
    if (sortMode === 'gaps') {
      return a.result.missingSkills.length - b.result.missingSkills.length || b.result.matchScore - a.result.matchScore
    }
    return b.result.matchScore - a.result.matchScore
  })

  const avg = Math.round(items.reduce((sum, it) => sum + it.result.matchScore, 0) / items.length)
  const commonGaps = commonNames(items, (r) => r.missingSkills.map((g) => g.skill))
  const commonStrengths = commonNames(items, (r) => r.matchedSkills)
  const soonItems = items.filter(soon)

  const withStandard = sorted.filter((it) => it.result.standardScores)
  const radarSeries = withStandard.map((it) => ({
    key: it.key,
    title: it.title,
    scores: it.result.standardScores,
    color: SERIES_COLORS[items.indexOf(it) % SERIES_COLORS.length],
  }))

  const dimAvg = STANDARD_DIMS.map((d) => ({
    ...d,
    avg: withStandard.length
      ? Math.round(withStandard.reduce((sum, it) => sum + it.result.standardScores[d.key], 0) / withStandard.length)
      : null,
  }))

  const extremes = (it) => {
    const s = it.result.standardScores
    if (!s) return null
    const list = STANDARD_DIMS.map((d) => ({ label: d.label, v: s[d.key] })).sort((a, b) => b.v - a.v)
    return { top: list[0], low: list[list.length - 1] }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-700">공고 {items.length}개 비교</h3>
          {items.length > 1 && (
            <p className="text-sm text-slate-500 mt-1">
              지금 지원하기 가장 좋은 공고: <strong className="text-slate-900">{best.title}</strong> ({best.result.matchScore}%)
            </p>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => downloadFile(`FitCheck_공고비교_${fileStamp()}.csv`, comparisonsToCsv(items), 'text/csv;charset=utf-8')}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-50 text-slate-600 hover:bg-slate-100 transition active:scale-95"
          >
            CSV 내보내기
          </button>
          <button type="button" onClick={onClear} className="text-xs font-semibold text-slate-400 hover:text-slate-600">
            전체 비우기
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="최고 적합도" value={`${byScore[0].result.matchScore}%`} sub={byScore[0].title} />
        <StatCard label="평균 적합도" value={`${avg}%`} sub={`공고 ${items.length}개 기준`} />
        <StatCard
          label="마감 임박 (7일 이내)"
          value={`${soonItems.length}개`}
          sub={soonItems.length ? soonItems.map((it) => it.title).join(', ') : '임박한 공고 없음'}
        />
        <StatCard
          label="가장 자주 부족한 역량"
          value={commonGaps.length ? commonGaps[0].name : '-'}
          sub={commonGaps.length ? `${commonGaps[0].count}개 공고에서 부족` : '겹치는 역량 없음'}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2 gap-3 flex-wrap">
          <h4 className="text-sm font-bold text-slate-700">공고 순위표</h4>
          <div className="inline-flex bg-[#F2F4F6] rounded-lg p-0.5">
            {SORT_MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => setSortMode(m.key)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-md transition ${
                  sortMode === m.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="text-left text-xs text-slate-400 border-b border-slate-100">
                <th className="font-semibold py-2 px-1 w-10">순위</th>
                <th className="font-semibold py-2 px-1">공고</th>
                <th className="font-semibold py-2 px-1 w-40">적합도</th>
                <th className="font-semibold py-2 px-1 w-24">마감</th>
                <th className="font-semibold py-2 px-1 w-14">부족</th>
                <th className="w-24" />
              </tr>
            </thead>
            <tbody>
              {sorted.map((it) => (
                <tr key={it.key} className="border-b border-slate-50 align-middle">
                  <td className="py-3 px-1 font-bold text-slate-400">{rankOf.get(it.key)}</td>
                  <td className="py-3 px-1 font-semibold text-slate-800">
                    {it.title}
                    {it.key === best.key && items.length > 1 && (
                      <span className="ml-2 text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">추천</span>
                    )}
                  </td>
                  <td className="py-3 px-1">
                    <div className="flex items-center gap-2">
                      <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-blue-600" style={{ width: `${it.result.matchScore}%` }} />
                      </div>
                      <span className="font-bold text-slate-900 w-9 text-right">{it.result.matchScore}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-1 text-slate-600 whitespace-nowrap">
                    {deadlineLabel(it.result)}
                    {soon(it) && (
                      <span className="ml-1.5 text-[10px] font-bold text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded">임박</span>
                    )}
                    {expired(it) && (
                      <span className="ml-1.5 text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">지남</span>
                    )}
                  </td>
                  <td className="py-3 px-1 text-slate-600">{it.result.missingSkills.length}개</td>
                  <td className="py-3 px-1 text-right whitespace-nowrap">
                    <button type="button" onClick={() => onOpen(it)} className="text-xs font-semibold text-blue-600 hover:underline mr-2">
                      보기
                    </button>
                    <button type="button" onClick={() => onRemove(it.key)} className="text-xs font-semibold text-slate-400 hover:text-slate-600">
                      삭제
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {withStandard.length > 0 && (
        <div>
          <h4 className="text-sm font-bold text-slate-700 mb-1">공통 기준 비교</h4>
          <p className="text-xs text-slate-400 mb-3">모든 공고를 같은 5가지 기준으로 채점한 점수예요. 색이 진할수록 잘 맞아요.</p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-center">
            <div>
              <RadarChart series={radarSeries} />
              <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 mt-2">
                {radarSeries.map((s) => (
                  <span key={s.key} className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                    {s.title}
                  </span>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs min-w-[360px]">
                <thead>
                  <tr className="text-slate-400">
                    <th className="text-left font-semibold py-1.5 pr-2">공고</th>
                    {STANDARD_DIMS.map((d) => (
                      <th key={d.key} className="font-semibold py-1.5 px-1 text-center">{d.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {withStandard.map((it) => (
                    <tr key={it.key}>
                      <td className="py-1 pr-2 font-semibold text-slate-700 max-w-[120px] truncate">{it.title}</td>
                      {STANDARD_DIMS.map((d) => {
                        const v = it.result.standardScores[d.key]
                        return (
                          <td key={d.key} className="p-0.5">
                            <div className={`rounded-md text-center font-bold py-1.5 ${heatClass(v)}`}>{v}</div>
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                  <tr>
                    <td className="pt-2 pr-2 font-semibold text-slate-400">평균</td>
                    {dimAvg.map((d) => (
                      <td key={d.key} className="pt-2 text-center font-bold text-slate-500">{d.avg ?? '-'}</td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {(commonStrengths.length > 0 || commonGaps.length > 0) && (
        <div className="space-y-4">
          {commonStrengths.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-700 mb-2.5">여러 공고에서 공통으로 통하는 강점</h4>
              <div className="flex flex-wrap gap-2">
                {commonStrengths.map((g) => (
                  <span key={g.name} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                    {g.name} · {g.count}개 공고
                  </span>
                ))}
              </div>
            </div>
          )}
          {commonGaps.length > 0 && (
            <div>
              <h4 className="text-sm font-bold text-slate-700 mb-2.5">여러 공고에서 공통으로 부족한 역량</h4>
              <div className="flex flex-wrap gap-2">
                {commonGaps.map((g) => (
                  <span key={g.name} className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100">
                    {g.name} · {g.count}개 공고
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <h4 className="text-sm font-bold text-slate-700 mb-2.5">공고별 강점과 보완점</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sorted.map((it) => {
            const ex = extremes(it)
            return (
              <div key={it.key} className="bg-[#F9FAFB] rounded-2xl p-4 border border-slate-100">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <p className="text-sm font-bold text-slate-800">{it.title}</p>
                  <span className="text-sm font-extrabold text-blue-600 shrink-0">{it.result.matchScore}%</span>
                </div>
                {ex && (
                  <p className="text-[11px] text-slate-500 mb-2">
                    가장 강한 항목 <strong className="text-slate-700">{ex.top.label} {ex.top.v}</strong> · 가장 약한 항목{' '}
                    <strong className="text-slate-700">{ex.low.label} {ex.low.v}</strong>
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {it.result.matchedSkills.slice(0, 4).map((skill) => (
                    <span key={skill} className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {it.result.missingSkills.slice(0, 3).map((g) => (
                    <span key={g.skill} className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700">
                      {g.skill}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SkeletonBar({ w = 'w-full' }) {
  return <div className={`h-2.5 rounded-full bg-slate-100 ${w}`} />
}

const ABOUT_TECH = [
  {
    group: '프론트엔드',
    items: [
      ['React 19', '화면 구성과 상태 관리'],
      ['Vite 8', '빌드와 개발 서버'],
      ['Tailwind CSS 4', '스타일링'],
    ],
  },
  {
    group: '백엔드',
    items: [
      ['Java 21 · Spring Boot 4', 'REST API 서버'],
      ['Jsoup', '공고 페이지 데이터 수집'],
      ['JDBC · PostgreSQL 드라이버', '분석 결과 저장과 조회'],
      ['요청 횟수 제한 필터', 'IP당 분석 1분 8회, 링크 가져오기 1분 20회로 AI 사용량 보호'],
    ],
  },
  {
    group: 'AI',
    items: [
      ['Google Gemini', '이력서·공고 분석. gemini-3.1-flash-lite를 먼저 쓰고 실패하면 gemini-3.6-flash로 교체'],
      ['구조화 출력 (JSON 스키마)', '점수·목록·마감일을 정해진 형식으로 받아 화면에 바로 사용'],
      ['Claude Code', '구현과 테스트에 활용한 AI 개발 도구'],
    ],
  },
  {
    group: '배포·운영',
    items: [
      ['단일 실행 jar', '프론트엔드를 Spring Boot에 포함해 서버 한 대, 포트 하나로 구동'],
      ['AWS EC2 · systemd', '서버 운영'],
      ['Supabase (PostgreSQL)', '분석 결과 저장, 내 이력 조회, 공유 링크에 사용. 서버만 접근하도록 행 수준 보안(RLS) 적용'],
      ['브라우저 저장소 (localStorage)', '공고 비교 목록과 내 브라우저 ID 보관'],
    ],
  },
]

const ABOUT_FEATURES = [
  ['이력서·공고 정밀 비교', '공고를 읽고 그 직무에 맞는 평가 항목 5~8개를 AI가 직접 정해 점수로 보여줘요. 개발뿐 아니라 마케팅, 디자인, 영업, CS 등 직군에 상관없이 써요.'],
  ['원티드 링크 자동 분석', '공고 링크만 넣으면 주요 업무, 자격요건, 우대사항, 마감일을 가져와 분석해요. 가져오지 못하면 요약 정보로 대체하고 그 사실을 알려줘요.'],
  ['공고 비교 대시보드', '여러 공고를 같은 5가지 기준으로 채점해 레이더 차트, 히트맵, 순위표로 비교해요. 마감 임박 표시와 공통 강점·부족 역량도 보여줘요.'],
  ['실행 가능한 Action Plan', '부족한 역량마다 보완 방법을 제안하고, 이력서에서 빠진 정보(Information Gap)를 찾아줘요.'],
  ['자소서·면접 준비', '공고에 맞춘 자소서 키워드와 예상 면접 질문, 답변 팁을 만들어줘요.'],
  ['내보내기', 'PDF 저장, 마크다운 파일 저장·복사, 공고 비교표 CSV를 지원해요.'],
  ['직군별 프리셋과 분석 옵션', '백엔드·프론트엔드·데이터/AI·기획/PM·마케팅·디자인·영업 예시를 한 번에 채우고, 결과에 보여줄 항목(역량 매칭률, 정보 누락, 마감 D-day, 자소서 키워드)을 골라요.'],
  ['이력 저장과 공유 링크', '분석 결과를 저장해 내 최근 이력을 다시 열어보고, 링크로 다른 사람에게 공유해요. 이력서·공고 원문은 저장하지 않아요.'],
]

const ABOUT_FLOW = [
  ['1', '입력', '이력서와 공고(텍스트 또는 링크)를 넣어요'],
  ['2', 'AI 분석', '서버가 공고를 수집하고 Gemini에 구조화 분석을 요청해요'],
  ['3', '리포트', '점수, 항목별 분석, 갭, 팁을 보여주고 비교 목록에 쌓아요'],
]

const ABOUT_SAFETY = [
  '마감일은 공고에 적혀 있을 때만 표시하고, 없으면 추측하지 않아요.',
  'AI 결과는 참고용이며 100% 정확하지 않다는 안내를 함께 보여줘요.',
  'AI 호출이 실패하면 재시도와 모델 교체로 버티고, 끝내 안 되면 안내 문구를 보여줘요.',
  '링크 가져오기는 내부망 주소 접근을 막고, IP당 요청 횟수를 제한해요.',
  'API 키와 DB 정보는 서버 설정 파일로만 관리하고 저장소와 배포 파일(jar)에 넣지 않아요.',
  '로그인 없이 브라우저가 만든 랜덤 ID로 "내 이력"만 보여주고, 이력서·공고 원문은 저장하지 않아요.',
  'DB는 외부 접근을 막고 서버만 접근해요(행 수준 보안).',
]

function AboutPage({ onStart }) {
  return (
    <div className="max-w-5xl mx-auto px-8 py-14 space-y-14">
      <section className="text-center">
        <span className="inline-block text-xs font-bold text-blue-600 bg-blue-50 px-3.5 py-1.5 rounded-full">
          기술 &amp; 특징
        </span>
        <h1 className="mt-5 text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.25]">
          FitCheck는 이렇게 만들었어요
        </h1>
        <p className="mt-4 text-slate-500 max-w-xl mx-auto leading-relaxed">
          내 이력서가 이 공고에 얼마나 맞는지, 무엇을 보완해야 하는지, 여러 공고 중 어디에 먼저 지원할지를 한 번에 알려주는 서비스예요.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="mt-7 px-6 py-3 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] text-white font-semibold text-sm active:scale-[0.98] transition"
        >
          분석 시작하기
        </button>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-5">동작 흐름</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {ABOUT_FLOW.map(([n, title, desc]) => (
            <div key={n} className="flex items-start gap-4 bg-white rounded-2xl p-5 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
              <span className="shrink-0 w-9 h-9 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">{n}</span>
              <div>
                <p className="font-bold text-slate-900">{title}</p>
                <p className="text-sm text-slate-500 mt-1 leading-relaxed">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-5">주요 특징</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ABOUT_FEATURES.map(([title, desc]) => (
            <div key={title} className="bg-white rounded-2xl p-6 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
              <div className="w-8 h-1 rounded-full bg-blue-500" />
              <p className="mt-4 font-bold text-slate-900">{title}</p>
              <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-5">사용한 기술</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {ABOUT_TECH.map((g) => (
            <div key={g.group} className="bg-white rounded-2xl p-6 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
              <p className="text-xs font-bold text-blue-600 uppercase tracking-wider">{g.group}</p>
              <ul className="mt-3 space-y-3">
                {g.items.map(([name, desc]) => (
                  <li key={name}>
                    <p className="text-sm font-bold text-slate-900">{name}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{desc}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold mb-5">신뢰성과 안전 장치</h2>
        <ul className="bg-white rounded-2xl p-6 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)] space-y-3">
          {ABOUT_SAFETY.map((line) => (
            <li key={line} className="flex items-start gap-3 text-sm text-slate-600 leading-relaxed">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />
              {line}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function App() {
  const [resumeText, setResumeText] = useState('')
  const [jobDescription, setJobDescription] = useState('')
  const [jdMode, setJdMode] = useState('text')
  const [jdUrl, setJdUrl] = useState('')
  const [extracting, setExtracting] = useState(false)
  const [extractNotice, setExtractNotice] = useState('')
  const [activePreset, setActivePreset] = useState(null)
  const [options, setOptions] = useState({ matchRate: true, infoGap: true, deadline: true, keywords: true })
  const [activeTab, setActiveTab] = useState('summary')

  const [result, setResult] = useState(null)
  const [resultId, setResultId] = useState(null)
  const [analyzedAt, setAnalyzedAt] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [history, setHistory] = useState([])
  const [comparisons, setComparisons] = useState(loadComparisons)
  const [page, setPage] = useState(() => (window.location.hash === '#about' ? 'about' : 'app'))

  useEffect(() => {
    const onHash = () => setPage(window.location.hash === '#about' ? 'about' : 'app')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const goPage = (next) => {
    window.location.hash = next === 'about' ? '#about' : ''
    setPage(next)
    window.scrollTo(0, 0)
  }
  const [toast, setToast] = useState('')

  const hasJd = jdMode === 'url' ? jdUrl.trim() : jobDescription.trim()
  const canSubmit = resumeText.trim() && hasJd && !loading && !extracting

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  const loadHistory = async () => {
    try {
      const res = await fetch('/api/match/history', { headers: { 'X-Client-Id': getClientId() } })
      if (res.ok) setHistory(await res.json())
    } catch {
      // 이력 조회 실패는 조용히 무시 (핵심 기능이 아님)
    }
  }

  useEffect(() => {
    loadHistory()
    const sharedId = new URLSearchParams(window.location.search).get('id')
    if (sharedId) {
      fetch(`/api/match/${sharedId}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => {
          setResult(data)
          setResultId(sharedId)
        })
        .catch(() => showToast('공유된 분석 결과를 찾을 수 없어요.'))
    }
  }, [])

  const handleAnalyze = async () => {
    setLoading(true)
    setError('')
    setResult(null)
    setActiveTab('summary')
    try {
      let jd = jobDescription
      if (jdMode === 'url') {
        jd = await extractFromUrl()
        if (!jd) return
      }
      const res = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Client-Id': getClientId() },
        body: JSON.stringify({ resumeText, jobDescription: jd }),
      })
      const data = await readJson(res)
      if (!res.ok || data.matchScore === undefined) {
        throw new Error(data.error || '서버가 응답하지 않아요. 잠시 후 다시 시도해주세요.')
      }
      setResult(data)
      setResultId(data.id || null)
      setAnalyzedAt(new Date())
      addComparison(data)
      loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(comparisons))
    } catch {
      // 저장 공간이 없어도 비교 기능 자체는 동작
    }
  }, [comparisons])

  const addComparison = (data) => {
    setComparisons((prev) => {
      const entry = {
        key: `${Date.now()}`,
        title: cleanTitle(data.postingTitle) || `공고 ${prev.length + 1}`,
        analyzedAt: new Date().toISOString(),
        result: data,
      }
      return [...prev, entry].slice(-MAX_COMPARISONS)
    })
  }

  const openComparison = (entry) => {
    setResult(entry.result)
    setResultId(entry.result.id || null)
    setAnalyzedAt(new Date(entry.analyzedAt))
    setActiveTab('summary')
  }

  const removeComparison = (key) => setComparisons((prev) => prev.filter((c) => c.key !== key))

  const openHistory = async (h) => {
    try {
      const res = await fetch(`/api/match/${h.id}`)
      const data = await readJson(res)
      if (!res.ok || data.matchScore === undefined) throw new Error()
      setResult({ ...data, id: h.id })
      setResultId(h.id)
      setAnalyzedAt(new Date(h.createdAt))
      setActiveTab('summary')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      showToast('이 분석 결과를 불러오지 못했어요.')
    }
  }

  const applyPreset = (preset) => {
    setResumeText(preset.resume)
    setJobDescription(preset.jd)
    setActivePreset(preset.label)
    setJdMode('text')
  }

  const extractFromUrl = async () => {
    if (!jdUrl.trim()) return null
    setExtracting(true)
    setExtractNotice('')
    try {
      const res = await fetch('/api/extract-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: jdUrl.trim() }),
      })
      const data = await readJson(res)
      if (!res.ok) throw new Error(data.error || '가져오기에 실패했습니다.')
      setJobDescription(data.text)
      setJdMode('text')
      if (data.likelyIncomplete) {
        setExtractNotice('이 페이지에서는 내용을 온전히 가져오지 못했어요. 아래 내용을 확인하고 필요하면 직접 보완한 뒤 분석해주세요.')
        return null
      }
      return data.text
    } catch (e) {
      setJdMode('text')
      setExtractNotice(e.message || '이 링크에서 내용을 가져오지 못했어요. 공고 내용을 직접 붙여넣어 주세요.')
      return null
    } finally {
      setExtracting(false)
    }
  }

  const toggleOption = (key) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const copyMarkdown = async () => {
    if (!result) return
    const ok = await copyText(resultToMarkdown(result))
    showToast(ok ? '마크다운이 클립보드에 복사됐어요.' : '복사에 실패했어요.')
  }

  const saveMarkdown = () => {
    if (!result) return
    const name = safeFileName(cleanTitle(result.postingTitle)) || '분석리포트'
    downloadFile(`FitCheck_${name}_${fileStamp()}.md`, resultToMarkdown(result), 'text/markdown;charset=utf-8')
    showToast('마크다운 파일을 저장했어요.')
  }

  const shareLink = async () => {
    if (!resultId) {
      showToast('DB가 연결되지 않아 공유 링크를 만들 수 없어요.')
      return
    }
    const url = `${window.location.origin}${window.location.pathname}?id=${resultId}`
    const ok = await copyText(url)
    showToast(ok ? '공유 링크가 복사됐어요.' : '복사에 실패했어요.')
  }

  const exportPdf = () => window.print()

  const isSample = !result && !loading
  const view = result ?? (isSample ? SAMPLE_RESULT : null)
  const dDay = useMemo(() => (view ? parseDDay(view.applicationDeadline) : null), [view])

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-slate-900 font-sans antialiased">
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/80 border-b border-black/[0.04] px-8 py-4 print:hidden">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <button type="button" onClick={() => goPage('app')} className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                F
              </div>
              <span className="text-xl font-bold tracking-tight text-slate-900">FitCheck</span>
            </button>
            <nav className="flex items-center gap-1">
              {[['app', '분석하기'], ['about', '기술 & 특징']].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => goPage(key)}
                  className={`text-sm font-semibold px-3.5 py-2 rounded-xl transition whitespace-nowrap ${
                    page === key ? 'bg-slate-900 text-white' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          {page === 'app' && (
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {JOB_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`text-sm font-semibold px-4 py-2 rounded-xl transition active:scale-95 whitespace-nowrap ${
                    activePreset === preset.label
                      ? 'bg-blue-600 text-white'
                      : 'text-blue-600 bg-blue-50 hover:bg-blue-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {page === 'about' ? (
        <AboutPage onStart={() => goPage('app')} />
      ) : (
        <>
      <section className="relative max-w-7xl mx-auto px-8 pt-14 pb-2 text-center print:hidden">
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[320px] rounded-full bg-blue-200/30 blur-3xl" />
        <div className="relative">
          <span className="inline-block text-xs font-bold text-blue-600 bg-blue-50 px-3.5 py-1.5 rounded-full">
            AI 채용 적합도 분석
          </span>
          <h1 className="mt-5 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.2]">
            내 이력서, <span className="text-blue-600">이 공고</span>에
            <br />
            얼마나 맞을까?
          </h1>
          <p className="mt-4 text-base text-slate-500">
            붙여넣기만 하면 항목별 분석부터 면접 질문까지 한 번에.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {HERO_CHIPS.map((chip) => (
              <span
                key={chip}
                className="text-xs font-semibold text-slate-600 bg-white border border-black/[0.06] px-3.5 py-1.5 rounded-full shadow-sm"
              >
                {chip}
              </span>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-5 bg-white rounded-3xl p-7 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-6 print:hidden">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">분석할 정보를 입력하세요</h2>
              <p className="text-sm text-slate-500 mt-1">이력서와 공고를 대조해 매칭률과 액션 플랜을 도출합니다.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-2">
                  내 이력서 / 보유 역량
                </label>
                <textarea
                  rows={6}
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder="경력, 주요 업무 경험, 보유 역량(기술·툴·자격 등)을 입력하세요."
                  className="w-full bg-[#F2F4F6] border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white transition resize-none outline-none"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider">
                    채용공고 JD (직무기술서)
                  </label>
                  <div className="inline-flex bg-[#F2F4F6] rounded-lg p-0.5">
                    <button
                      type="button"
                      onClick={() => setJdMode('text')}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-md transition ${
                        jdMode === 'text' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      텍스트 붙여넣기
                    </button>
                    <button
                      type="button"
                      onClick={() => setJdMode('url')}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-md transition ${
                        jdMode === 'url' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
                      }`}
                    >
                      원티드 공고 URL 링크
                    </button>
                  </div>
                </div>

                {jdMode === 'url' ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={jdUrl}
                        onChange={(e) => setJdUrl(e.target.value)}
                        placeholder="https://www.wanted.co.kr/wd/..."
                        className="flex-1 bg-[#F2F4F6] border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white transition outline-none"
                      />
                      <button
                        type="button"
                        disabled={!jdUrl.trim() || extracting}
                        onClick={extractFromUrl}
                        className="px-4 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold transition active:scale-95 shrink-0"
                      >
                        {extracting ? '가져오는 중...' : '가져오기'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-400">
                      공고 페이지에서 텍스트를 자동으로 가져와요. 페이지 구조에 따라 일부 내용은 못 가져올 수 있어요.
                    </p>
                  </div>
                ) : (
                  <>
                    <textarea
                      rows={6}
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      placeholder="채용공고의 자격요건, 우대사항 텍스트를 붙여넣으세요."
                      className="w-full bg-[#F2F4F6] border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-blue-600 focus:bg-white transition resize-none outline-none"
                    />
                    {extractNotice && (
                      <p className="text-xs font-semibold text-amber-600 bg-amber-50 rounded-xl p-2.5 mt-2">
                        {extractNotice}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">맞춤 분석 옵션</h3>
              <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                {ANALYSIS_OPTIONS.map((opt) => (
                  <label key={opt.key} className="flex items-start gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options[opt.key]}
                      onChange={() => toggleOption(opt.key)}
                      className="mt-0.5 accent-blue-600"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={!canSubmit}
              onClick={handleAnalyze}
              className="w-full py-4 rounded-2xl bg-[#3182F6] hover:bg-[#1B64DA] disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-base shadow-sm active:scale-[0.98] transition duration-150 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                  분석 중...
                </>
              ) : (
                '분석 리포트 생성하기'
              )}
            </button>
            {error && <p className="text-sm font-semibold text-red-600 bg-red-50 rounded-xl p-3">{error}</p>}

            {history.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">내 최근 분석 이력</h3>
                <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {history.map((h) => (
                    <li key={h.id}>
                      <button
                        type="button"
                        onClick={() => openHistory(h)}
                        className="w-full text-left flex gap-3 bg-[#F9FAFB] hover:bg-slate-100 rounded-xl p-3 transition"
                      >
                        <span className="shrink-0 w-8 h-8 rounded-full bg-blue-50 text-blue-600 font-bold text-xs flex items-center justify-center">
                          {h.matchScore}
                        </span>
                        <div className="min-w-0">
                          {cleanTitle(h.postingTitle) && (
                            <p className="text-xs font-bold text-slate-800 truncate">{cleanTitle(h.postingTitle)}</p>
                          )}
                          <p className="text-xs text-slate-600 line-clamp-2">{h.summary}</p>
                          <span className="text-[11px] text-slate-400">{formatDate(h.createdAt)}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="lg:col-span-7 bg-white rounded-3xl p-8 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.04)] print:shadow-none print:border-none print:p-0">
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 mb-6 print:hidden">
              {RESULT_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`text-sm font-semibold px-4 py-3 whitespace-nowrap border-b-2 transition ${
                    activeTab === tab.key
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab.key === 'compare' ? `${tab.label} (${comparisons.length})` : tab.label}
                </button>
              ))}
            </div>

            {activeTab === 'compare' && (
              <ComparePanel
                items={comparisons}
                onOpen={openComparison}
                onRemove={removeComparison}
                onClear={() => setComparisons([])}
              />
            )}

            {activeTab !== 'compare' && loading && (
              <div className="min-h-[380px] flex flex-col items-center justify-center text-center gap-2">
                <span className="w-8 h-8 rounded-full border-[3px] border-slate-200 border-t-blue-600 animate-spin mb-1" />
                <p className="font-bold text-slate-900">AI가 분석하고 있습니다...</p>
                <span className="text-sm text-slate-400">보통 5~15초 정도 걸려요</span>
                <div className="w-full max-w-sm space-y-2 mt-6">
                  <SkeletonBar w="w-full" />
                  <SkeletonBar w="w-5/6" />
                  <SkeletonBar w="w-2/3" />
                </div>
              </div>
            )}

            {activeTab !== 'compare' && isSample && (
              <div className="mb-6 flex items-center gap-2 text-xs font-semibold text-blue-700 bg-blue-50 rounded-xl px-3.5 py-2.5 print:hidden">
                <span>예시 리포트</span>
                <span className="font-normal text-blue-600/80">
                  왼쪽에 이력서와 채용공고를 입력하면 내 결과로 바뀌어요.
                </span>
              </div>
            )}

            {activeTab !== 'compare' && view && (
              <div className="animate-[fadeIn_0.35s_ease]">
                <div className="flex items-start justify-between border-b border-slate-100 pb-6 mb-6">
                  <div>
                    <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">Fit Score</span>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-5xl font-extrabold tracking-tight text-slate-900">
                        {view.matchScore}%
                      </span>
                      <span
                        className={`text-sm font-semibold px-2.5 py-0.5 rounded-full ${scoreTier(view.matchScore).badge}`}
                      >
                        {scoreTier(view.matchScore).label}
                      </span>
                    </div>
                  </div>
                  {options.deadline && dDay !== null && (
                    <div className="text-right shrink-0">
                      <span className="text-xs text-slate-400">마감 우선순위</span>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">
                        {dDay >= 0 ? `D-${dDay}` : '마감'}
                      </p>
                    </div>
                  )}
                  {!(options.deadline && dDay !== null) && analyzedAt && (
                    <div className="text-right shrink-0">
                      <span className="text-xs text-slate-400">분석 시각</span>
                      <p className="text-sm font-bold text-slate-800 mt-0.5">{formatDate(analyzedAt)}</p>
                    </div>
                  )}
                </div>

                <div className={activeTab === 'summary' ? 'space-y-6 print:block' : 'hidden print:block print:mt-6'}>
                  <h3 className="text-sm font-bold text-slate-700 print:mb-2">종합 매칭 요약</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{view.summary}</p>
                  {options.matchRate && (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-sm font-bold text-slate-700 mb-2.5">일치하는 역량 (Fit)</h4>
                        <div className="flex flex-wrap gap-2">
                          {view.matchedSkills.map((skill) => (
                            <span
                              key={skill}
                              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-700 mb-2.5">보완 필요 역량 (Gap)</h4>
                        <div className="flex flex-wrap gap-2">
                          {view.missingSkills.map((gap) => (
                            <span
                              key={gap.skill}
                              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-100"
                            >
                              {gap.skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  {options.deadline && (
                    <p className="text-xs text-slate-400">
                      마감일: {view.applicationDeadline ? view.applicationDeadline : '공고에 명시된 마감일 없음'}
                    </p>
                  )}
                </div>

                <div className={activeTab === 'matrix' ? 'space-y-5 print:block' : 'hidden print:block print:mt-6'}>
                  <h3 className="text-sm font-bold text-slate-700 print:mb-2">항목별 상세 분석</h3>
                  <div className="space-y-5">
                    {view.categoryScores.map((cat) => (
                      <div key={cat.category}>
                        <div className="flex justify-between text-sm font-semibold text-slate-700 mb-1">
                          <span>{cat.category}</span>
                          <span>{cat.score}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-all duration-500"
                            style={{ width: `${cat.score}%` }}
                          />
                        </div>
                        <p className="text-xs text-slate-500 mt-1.5">{cat.comment}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className={activeTab === 'action' ? 'space-y-6 print:block' : 'hidden print:block print:mt-6'}>
                  <h3 className="text-sm font-bold text-slate-700 print:mb-2">Action Plan &amp; Gap</h3>
                  <div className="bg-[#F9FAFB] rounded-2xl p-5 border border-slate-100 space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">맞춤형 지원 전략</h4>
                    <ul className="text-sm text-slate-700 space-y-1.5 list-disc list-inside">
                      {view.missingSkills.map((gap) => (
                        <li key={gap.skill}>
                          <strong>{gap.skill}</strong>: {gap.suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                  {options.infoGap && view.informationGaps.length > 0 && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-700 mb-2.5">Information Gap (누락/미표기 정보)</h4>
                      <ul className="text-sm text-slate-700 space-y-1.5 list-disc list-inside">
                        {view.informationGaps.map((gap) => (
                          <li key={gap}>{gap}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {options.deadline && (
                    <p className="text-xs text-slate-400">
                      마감일: {view.applicationDeadline ? view.applicationDeadline : '공고에 명시된 마감일 없음'}
                    </p>
                  )}
                </div>

                <div className={activeTab === 'tips' ? 'space-y-6 print:block' : 'hidden print:block print:mt-6'}>
                  <h3 className="text-sm font-bold text-slate-700 print:mb-2">면접/자소서 팁</h3>
                  {options.keywords && (
                    <div>
                      <h4 className="text-sm font-bold text-slate-700 mb-2.5">자소서 추천 키워드</h4>
                      <div className="flex flex-wrap gap-2">
                        {view.coverLetterKeywords.map((keyword) => (
                          <span
                            key={keyword}
                            className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-100"
                          >
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <h4 className="text-sm font-bold text-slate-700 mb-2.5">예상 면접 질문</h4>
                    <ul className="space-y-2">
                      {view.interviewQuestions.map((q) => (
                        <li key={q.question} className="bg-[#F9FAFB] border-l-2 border-blue-600 rounded-r-xl p-3">
                          <p className="text-sm font-semibold text-slate-800">Q. {q.question}</p>
                          <p className="text-xs text-slate-500 mt-1">{q.tip}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {!isSample && (
                  <p className="mt-8 text-xs text-slate-400 text-center">AI가 생성한 참고용 분석이에요. 100% 정확하지 않을 수 있으니 참고로만 활용해 주세요.</p>
                )}

                {!isSample && (<div className="flex flex-wrap gap-2 mt-8 pt-6 border-t border-slate-100 print:hidden">
                  <button
                    type="button"
                    onClick={exportPdf}
                    className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition active:scale-95"
                  >
                    리포트 PDF 저장
                  </button>
                  <button
                    type="button"
                    onClick={copyMarkdown}
                    className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition active:scale-95"
                  >
                    마크다운 복사
                  </button>
                  <button
                    type="button"
                    onClick={saveMarkdown}
                    className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition active:scale-95"
                  >
                    마크다운 파일 저장
                  </button>
                  <button
                    type="button"
                    onClick={shareLink}
                    className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-slate-50 text-slate-600 hover:bg-slate-100 transition active:scale-95"
                  >
                    분석 링크 공유
                  </button>
                </div>)}
              </div>
            )}
          </section>
        </div>
      </main>

      <section className="max-w-7xl mx-auto px-8 pb-16 print:hidden">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          {STEPS.map((step, i) => (
            <div key={step.title} className="flex items-center gap-4 bg-white rounded-2xl p-5 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
              <span className="shrink-0 w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-slate-900">{step.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white rounded-2xl p-5 border border-black/[0.04] shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
              <div className={`w-8 h-1 rounded-full ${f.bar}`} />
              <p className="mt-4 font-bold text-slate-900">{f.title}</p>
              <p className="text-xs text-slate-500 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

        </>
      )}

      <footer className="border-t border-black/[0.04] py-8 text-center print:hidden">
        <p className="text-xs text-slate-500 mb-1.5">AI가 생성한 참고용 분석이에요. 100% 정확하지 않을 수 있으니 참고로만 활용해 주세요.</p>
        <p className="text-xs text-slate-400">
          Gemini · Spring Boot · React 로 만들었어요 · 2026 원티드 AI Championship 출품작
        </p>
      </footer>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-lg z-50 print:hidden">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
