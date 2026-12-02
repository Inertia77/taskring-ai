import { useState } from 'react'
import type { TodayPlanItem } from '../../data/dailyPlans/models'
import {executionZh} from './todayLabels'
import type { TaskAction } from '../../data/execution/models'

export interface ExecutionDetails {
  progressPercent?: number | null
  remainingMinutes?: number | null
  actualMinutes?: number | null
  reason?: string | null
  note?: string | null
}

interface TodayExecutionControlsProps {
  item: TodayPlanItem
  busy: boolean
  online: boolean
  blockedReason?: string | null
  localized?: boolean
  onAction: (action: TaskAction, details?: ExecutionDetails) => Promise<void>
  onFeedback: (content: string) => Promise<void>
}

const terminalStates = new Set(['done', 'skipped', 'deferred', 'cancelled'])

export function TodayExecutionControls({
  item,
  busy,
  online,
  blockedReason = null,
  localized=false,
  onAction,
  onFeedback,
}: TodayExecutionControlsProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [detailMode, setDetailMode] = useState<'partial' | 'feedback' | null>(null)
  const [progress, setProgress] = useState('')
  const [remaining, setRemaining] = useState('')
  const [actual, setActual] = useState('')
  const [note, setNote] = useState('')
  const [feedback, setFeedback] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const state = item.current_state
  const isDone = state === 'done'
  const isTerminal = terminalStates.has(state)
  const canDone = ['planned', 'started', 'partial', 'blocked'].includes(state)
  const disabled = busy || Boolean(blockedReason)

  const run = async (action: TaskAction, details?: ExecutionDetails) => {
    setMessage(null)
    try {
      await onAction(action, details)
      setMenuOpen(false)
      setDetailMode(null)
      setProgress('')
      setRemaining('')
      setActual('')
      setNote('')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The action could not be recorded.')
    }
  }

  const submitPartial = async () => {
    const progressValue = progress.trim() === '' ? null : Number(progress)
    const remainingValue = remaining.trim() === '' ? null : Number(remaining)
    const actualValue = actual.trim() === '' ? null : Number(actual)

    if (progressValue === null && remainingValue === null) {
      setMessage((localized?"请填写完成百分比或剩余分钟数。":"Partial requires Progress % or Remaining minutes."))
      return
    }
    if (progressValue !== null && (!Number.isFinite(progressValue) || progressValue <= 0 || progressValue >= 100)) {
      setMessage((localized?"完成百分比必须大于0且小于100。":"Progress must be greater than 0 and less than 100."))
      return
    }
    if (remainingValue !== null && (!Number.isInteger(remainingValue) || remainingValue < 0)) {
      setMessage((localized?"剩余分钟数须为非负整数。":"Remaining minutes must be a whole number of zero or more."))
      return
    }
    if (actualValue !== null && (!Number.isInteger(actualValue) || actualValue < 0)) {
      setMessage((localized?"实际耗时须为非负整数。":"Actual minutes must be a whole number of zero or more."))
      return
    }

    await run('partial', {
      progressPercent: progressValue,
      remainingMinutes: remainingValue,
      actualMinutes: actualValue,
      note: note.trim() || null,
    })
  }

  const submitFeedback = async () => {
    const content = feedback.trim()
    if (!content) {
      setMessage((localized?"备注不能为空。":"Feedback cannot be empty."))
      return
    }
    setMessage(null)
    try {
      await onFeedback(content)
      setFeedback('')
      setDetailMode(null)
      setMenuOpen(false)
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Feedback could not be saved.')
    }
  }

  return (
    <div className="execution-controls" aria-label={localized?'执行操作：'+item.task.title:`Execution controls for ${item.task.title}`}>
      <div className="execution-primary-row">
        {canDone || isDone ? (
          <label className="done-control">
            <input
              type="checkbox"
              checked={isDone}
              disabled={disabled || isDone || !canDone}
              onChange={() => void run('done')}
              aria-label={localized?'完成 '+item.task.title:`Mark ${item.task.title} done`}
            />
            <span>{localized?(isDone?'已完成':'完成'):(isDone ? 'Done' : 'Mark done')}</span>
          </label>
        ) : (
          <span className="execution-state-label">{localized?executionZh[state]||state:state}</span>
        )}

        <button
          type="button"
          className="tertiary-button compact-action-button"
          aria-expanded={menuOpen}
          onClick={() => {
            setMenuOpen((open) => !open)
            setDetailMode(null)
            setMessage(null)
          }}
          disabled={disabled}
        >
          {localized?'操作':'Actions'}
        </button>
      </div>

      {menuOpen ? (
        <div className="execution-action-panel">
          <div className="execution-action-grid">
            {state === 'planned' ? <button type="button" onClick={() => void run('started')} disabled={disabled} >{localized?'开始':'Start'}</button> : null}
            {['planned', 'started', 'partial'].includes(state) ? (
              <button type="button" onClick={() => setDetailMode('partial')} disabled={disabled} >{localized?'部分完成':'Partial'}</button>
            ) : null}
            {['planned', 'started'].includes(state) ? <button type="button" onClick={() => void run('skipped')} disabled={disabled} >{localized?'今日跳过':'Skip Today'}</button> : null}
            {['planned', 'started', 'partial', 'blocked'].includes(state) ? <button type="button" onClick={() => void run('deferred')} disabled={disabled} >{localized?'延期':'Defer'}</button> : null}
            {['planned', 'started', 'partial'].includes(state) ? <button type="button" onClick={() => void run('blocked')} disabled={disabled} >{localized?'受阻':'Blocked'}</button> : null}
            {['planned', 'started', 'partial', 'blocked'].includes(state) ? <button type="button" onClick={() => void run('cancelled')} disabled={disabled} >{localized?'取消任务':'Cancel'}</button> : null}
            {(isTerminal || state === 'blocked') ? <button type="button" onClick={() => void run('reopened')} disabled={disabled} >{localized?'重新打开':'Reopen'}</button> : null}
            <button type="button" onClick={() => setDetailMode('feedback')} disabled={disabled} >{localized?'添加备注':'Add Feedback'}</button>
          </div>

          {detailMode === 'partial' ? (
            <fieldset className="execution-detail-form" disabled={disabled}>
              <legend>{localized?"记录完成进度":"Record partial progress"}</legend>
              <label>
                <span>{localized?"完成百分比":"Progress %"}</span>
                <input type="number" min="1" max="99" step="1" value={progress} onChange={(event) => setProgress(event.target.value)} />
              </label>
              <label>
                <span>{localized?"剩余分钟数":"Remaining minutes"}</span>
                <input type="number" min="0" step="1" value={remaining} onChange={(event) => setRemaining(event.target.value)} />
              </label>
              <label>
                <span>{localized?"实际耗时（分钟）":"Actual minutes"}</span>
                <input type="number" min="0" step="1" value={actual} onChange={(event) => setActual(event.target.value)} />
              </label>
              <label className="execution-detail-wide">
                <span>{localized?"备注":"Note"}</span>
                <textarea rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
              </label>
              <button type="button" className="primary-button" onClick={() => void submitPartial()} >{localized?'保存进度':'Save Partial'}</button>
            </fieldset>
          ) : null}

          {detailMode === 'feedback' ? (
            <fieldset className="execution-detail-form" disabled={disabled}>
              <legend>{localized?"添加备注":"Add feedback"}</legend>
              <label className="execution-detail-wide">
                <span>{localized?"记录执行情况或补充信息":"What should TaskRing remember?"}</span>
                <textarea rows={3} value={feedback} onChange={(event) => setFeedback(event.target.value)} />
              </label>
              <button type="button" className="primary-button" onClick={() => void submitFeedback()} >{localized?'保存备注':'Save Feedback'}</button>
            </fieldset>
          ) : null}
        </div>
      ) : null}

      {!online ? <p className="execution-offline-hint">{localized?"离线：操作将保存在本机，等待同步。":"Offline: actions are saved on this device as Pending Sync."}</p> : null}
      {blockedReason ? <p className="action-message error" role="alert">{blockedReason}</p> : null}
      {message ? <p className="action-message error" role="alert">{message}</p> : null}
    </div>
  )
}
