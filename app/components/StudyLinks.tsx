// Abstract line drawings. They carry no experimental or company data.
const studies = [
  ['orchestration', '多 Agent 编排', '怎样交付正确的版本？'],
  ['optimization', '阈值寻优', '哪些订单受到影响？'],
  ['risk-lab', 'Risk Decision Lab', '公开代码与可复现实验'],
] as const;

function StudyMark({ topic }: {topic: typeof studies[number][0]}) {
  return <svg viewBox="0 0 88 72" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
    {topic === 'orchestration' ? <>
      <path d="M10 36C28 36 23 12 43 12S60 36 78 36M10 36H78M10 36C28 36 23 60 43 60S60 36 78 36"/>
      {[[10,36],[43,12],[43,60],[78,36]].map(([x,y])=><circle key={x+'-'+y} cx={x} cy={y} r="4.5" fill="var(--deep)"/>)}
      <path d="M43 29l7 7-7 7-7-7z" stroke="none" fill="var(--gold)"/>
    </> : topic === 'optimization' ? <>
      <path d="M4 58H84M4 43H84M4 28H84M4 13H84" opacity=".25" strokeDasharray="2 3"/>
      <path d="M5 58C28 57 24 17 42 17S57 57 83 58"/>
      <path d="M5 57C27 56 34 53 43 44S62 22 83 21" stroke="var(--gold)"/>
      <path d="M52 7V64" strokeDasharray="3 3"/><circle cx="52" cy="34" r="4" fill="var(--gold)" stroke="none"/>
    </> : <>
      <path d="M9 33l35 17 35-17M9 45l35 17 35-17M9 21l35-16 35 16-35 17z"/>
      <path d="M28 21l16-7 16 7-16 8z" fill="var(--gold)" stroke="none"/>
      <path d="M44 40V61" strokeDasharray="2 3"/>
    </>}
  </svg>;
}

export function StudyLinks() {
  return <nav className="hero-proof study-links" aria-label="实验与作品">
    {studies.map(([id,title,question]) => <a key={id} href={'#'+id}>
      <StudyMark topic={id}/><span><b>{title}</b><span>{question}</span></span>
    </a>)}
  </nav>;
}
