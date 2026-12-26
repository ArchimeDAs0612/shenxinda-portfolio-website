'use client';

import { useState } from 'react';
import { deepDiveHref } from './deepDiveHref';

export function VersionStudy() {
  const [pinned, setPinned] = useState(true);
  return <article id="orchestration" className="study">
    <div className="study-copy">
      <p className="study-label">多 Agent 编排 · 本地对照</p>
      <h3>要查的是旧表，<br />为什么交来一张新表？</h3>
      <p>收到“看看上次的表”这句话，接手的 Agent 可能会重新计算。我让接手方独立导出，再对照归档检查版本和内容。把“只能读取指定版本”写进交接要求后，再检查能否准确复现。</p>
      <details>
        <summary>我怎样验证交接方法</summary>
        <p>我把请求和比对范围固定下来，分别检查首轮交付和补交结果。为了区分指令改写和程序校验各自的作用，我又安排了只改指令的对照。</p>
        <p>在复核实验中，我固定初稿与复核预算。优先检查会影响多项判断的共同前提，减少了该组任务的误选，但复核耗时更长。</p>
      </details>
      <a href={deepDiveHref('p04')}>读 FieldOps 工程案例</a>
    </div>
    <figure className="study-figure routing">
      <figcaption>交接模拟 <span>示意版本</span></figcaption>
      <div className="study-switch" role="group" aria-label="交接条件" data-end={pinned}>
        <button type="button" aria-pressed={!pinned} onClick={()=>setPinned(false)}>只转述需求</button>
        <button type="button" aria-pressed={pinned} onClick={()=>setPinned(true)}>限定归档版本</button>
      </div>
      <div className={'version-map '+(pinned?'archived':'recomputed')} aria-hidden="true">
        <span>查看旧表</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          <path className="old-path" d="M0 50 C45 50 35 22 86 22 H100" />
          <path className="new-path" d="M0 50 C45 50 35 78 86 78 H100" />
        </svg>
        <div><span>读取归档</span><span>重新计算</span></div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
          <path className="old-path" d="M0 22 C58 22 58 50 100 50"/>
          <path className="new-path" d="M0 78 C58 78 58 50 100 50"/>
        </svg>
        <span key={String(pinned)}>{pinned ? '版本一致' : '版本不符'}</span>
      </div>
      <p role="status">{pinned ? '只读取指定归档，接手方交回原版本，逐项比对通过。' : '这次接手方用了新输入重算。格式正确，结果却和归档不同。'}</p>
    </figure>
  </article>;
}

// A tiny, invented set explains set union without exposing any real data, cutoffs or volumes.
const orders = ['A','B','C','D','E','F'];
const policyB = ['C','D','E'];
export function CoverageStudy() {
  const [adjusted, setAdjusted] = useState(true);
  const policyA = adjusted ? ['A','B'] : ['A','B','C'];
  const coverage = new Set([...policyA,...policyB]);
  const rows = [
    {name:'策略甲', matches:policyA},
    {name:'策略乙', matches:policyB},
    {name:'合并去重', matches:[...coverage]},
  ];
  return <article id="optimization" className="study">
    <div className="study-copy">
      <p className="study-label">决策优化 · 合成回放</p>
      <h3>单条策略命中变少，<br />总覆盖也会下降吗？</h3>
      <p>接手阈值寻优的稳定性研究后，我先用合成订单独立复算。同一笔订单可能同时命中多条策略。只看一条策略的变化，很容易高估调整的影响。</p>
      <details>
        <summary>数值精度与中断恢复怎么查</summary>
        <p>先核对临界值附近的判定，再换时间窗口，比较每条策略命中的订单和合并后的订单集合。任务中断后，除了排查重复执行，还要确认结果真的写全。</p>
        <p>这些检查用来确定原工程的复测顺序。当前证据限于独立合成回放，尚未在原工程复跑，也未衡量线上收益。</p>
      </details>
      <a href="#risk-discovery">回看候选筛选与模型验证</a>
    </div>
    <figure className="study-figure coverage">
      <figcaption>订单覆盖 <span>虚构示例</span></figcaption>
      <div className="study-switch" role="group" aria-label="策略甲的阈值" data-end={adjusted}>
        <button type="button" aria-pressed={!adjusted} onClick={()=>setAdjusted(false)}>调整前</button>
        <button type="button" aria-pressed={adjusted} onClick={()=>setAdjusted(true)}>收紧策略甲</button>
      </div>
      <table aria-label="虚构订单在不同策略下的命中情况">
        <thead><tr><th scope="col">订单</th>{orders.map(o=><th scope="col" key={o}>{o}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.name}><th scope="row">{row.name}</th>
          {orders.map(o => {
            const hit = row.matches.includes(o);
            return <td key={o}>
              <span key={o === 'C' ? String(adjusted) : o} aria-label={hit ? '命中' : '未命中'} role="img">{hit ? '●' : '–'}</span>
            </td>;
          })}
        </tr>)}</tbody>
      </table>
      <p role="status">{adjusted ? '甲不再命中 C，但乙仍命中 C。合并后依然覆盖 A 至 E。' : '甲和乙都命中 C。合并时只算一次，共覆盖 A 至 E。'}</p>
    </figure>
  </article>;
}

export function DecisionStudies() {
  return <div className="study-pair"><VersionStudy/><CoverageStudy/></div>;
}
