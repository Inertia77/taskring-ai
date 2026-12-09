import { useEffect, useMemo, useState } from 'react'
const managementZh:Record<string,string>={normal:'普通',active:'进行中',waiting:'等待',paused:'暂停',someday:'以后处理',done:'已完成',completed:'已完成',blocked:'受阻',cancelled:'已取消',low:'低',high:'高',critical:'紧急',any:'不限',deep:'专注',flex:'灵活',routine:'常规',game:'游戏'}
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatLocalDateTime, isoToLocalDateTimeValue, isoToJstDateTimeValue, jstDateTimeToIso } from '../../data/dateTime'
import {
  type ProjectDraft,
  type TaskDraft,
  validateProjectDraft,
  validateTaskDraft,
} from '../../data/formValidation'
import {
  EXECUTION_CONTEXTS,
  PRIORITY_HINTS,
  PROJECT_MANAGEABLE_STATUSES,
  TASK_KINDS,
  TASK_MANAGEABLE_STATUSES,
  isAssignableProject,
  type Project,
  type ProjectCreateInput,
  type ProjectUpdateInput,
  type Task,
  type TaskCreateInput,
  type TaskUpdateInput,
} from '../../data/models'
import { createProjectRepository, type ProjectRepository } from '../../data/projects/projectRepository'
import { managementQueryKeys } from '../../data/queryKeys'
import { createTaskRepository, type TaskRepository } from '../../data/tasks/taskRepository'
import { supabase } from '../../lib/supabaseClient'

export interface ManagementRepositories {
  tasks: TaskRepository
  projects: ProjectRepository
}

interface TasksPageProps {
  userId: string
  online: boolean
  repositories?: ManagementRepositories
  initialCreate?: 'task' | 'project'
  initialSurface?: 'tasks' | 'projects'
  initialSearch?: string
  initialTargetId?: string
  fixedSurface?: boolean
  localized?: boolean
}

type Surface = 'tasks' | 'projects'
type TaskEditorState = { mode: 'create' } | { mode: 'edit'; task: Task }
type ProjectEditorState = { mode: 'create' } | { mode: 'edit'; project: Project }

const terminal=(status:string)=>['done','completed','cancelled'].includes(status)
const overdue=(status:string,due:string|null,now:number,dateOnly=false)=>!terminal(status)&&!!due&&Number.isFinite(Date.parse(dateOnly?due+'T23:59:59.999+09:00':due))&&Date.parse(dateOnly?due+'T23:59:59.999+09:00':due)<now
const jstDateTime=(value:string|null)=>value&&Number.isFinite(Date.parse(value))?new Date(Date.parse(value)+9*3600000).toISOString().slice(0,16).replace('T',' ')+' JST':null

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message
  return 'The server request failed.'
}

function FieldError({ message }: { message?: string }) {
  return message ? <span className="field-error" role="alert">{message}</span> : null
}

function TaskEditor({
  state,
  localized=false,
  projects,
  busy,
  onSave,
  onClose,
}: {
  state: TaskEditorState
  localized?: boolean
  projects: Project[]
  busy: boolean
  onSave: (input: TaskCreateInput | TaskUpdateInput) => Promise<void>
  onClose: () => void
}) {
  const task = state.mode === 'edit' ? state.task : null
  const [draft, setDraft] = useState<TaskDraft>({
    title: task?.title ?? '',
    description: task?.description ?? '',
    projectId: task?.project_id ?? '',
    priorityHint: task?.priority_hint ?? '',
    dueAtLocal: (localized?isoToJstDateTimeValue:isoToLocalDateTimeValue)(task?.due_at ?? null),
    notBeforeLocal: (localized?isoToJstDateTimeValue:isoToLocalDateTimeValue)(task?.not_before ?? null),
    estimateMinutes: task?.estimate_minutes?.toString() ?? '',
    remainingMinutes: task?.remaining_minutes?.toString() ?? '',
    executionContext: task?.execution_context ?? 'any',
    taskKind: task?.task_kind ?? 'normal',
    status: task?.status ?? 'active',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const allowedProjectIds = useMemo(() => new Set(projects.map((project) => project.id)), [projects])

  const set = (field: keyof TaskDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = validateTaskDraft(draft, allowedProjectIds, state.mode,localized?jstDateTimeToIso:undefined)
    if (!result.value) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    await onSave(result.value)
  }

  return (
    <section className="management-editor" aria-labelledby="task-editor-title">
      <div className="management-editor-heading">
        <div>
          <p className="page-kicker">{localized?"单次任务定义":"Task definition"}</p>
          <h2 id="task-editor-title">{state.mode === 'create' ? (localized?"新增任务":"New Task") : (localized?"编辑任务":"Edit Task")}</h2>
        </div>
        <button type="button" className="quiet-button" onClick={onClose} disabled={busy}>{localized?"关闭":"Close"}</button>
      </div>

      <form className="management-form" onSubmit={(event) => void submit(event)} noValidate>
        <label>
          {localized?"名称":"Title"}
          <input value={draft.title} onChange={(event) => set('title', event.target.value)} aria-invalid={Boolean(errors.title)} />
          <FieldError message={errors.title} />
        </label>

        <label>
          {localized?"说明":"Description"} <span className="optional-label">{localized?"可选":"Optional"}</span>
          <textarea value={draft.description} onChange={(event) => set('description', event.target.value)} rows={3} />
        </label>

        <div className="form-grid">
          <label>
            {localized?"关联项目":"Project"}
            <select value={draft.projectId} onChange={(event) => set('projectId', event.target.value)} aria-invalid={Boolean(errors.projectId)}>
              <option value="">{localized?"未关联项目":"No Project"}</option>
              {projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}
            </select>
            <FieldError message={errors.projectId} />
          </label>

          <label>
            {localized?"优先级":"Priority"} <span className="optional-label">{localized?"可选":"Optional"}</span>
            <select value={draft.priorityHint} onChange={(event) => set('priorityHint', event.target.value)}>
              <option value="">{localized?"无":"None"}</option>
              {PRIORITY_HINTS.map((priority) => <option key={priority} value={priority}>{localized?managementZh[priority]||priority:priority}</option>)}
            </select>
          </label>
        </div>

        <div className="form-grid">
          <label>
            {localized?"截止时间":"Due"} <span className="optional-label">{localized?"日本时间 JST":"Local time"}</span>
            <input type="datetime-local" value={draft.dueAtLocal} onChange={(event) => set('dueAtLocal', event.target.value)} aria-invalid={Boolean(errors.dueAtLocal)} />
            <FieldError message={errors.dueAtLocal} />
          </label>
          <label>
            {localized?"最早开始时间":"Not before"} <span className="optional-label">{localized?"日本时间 JST":"Local time"}</span>
            <input type="datetime-local" value={draft.notBeforeLocal} onChange={(event) => set('notBeforeLocal', event.target.value)} aria-invalid={Boolean(errors.notBeforeLocal)} />
            <FieldError message={errors.notBeforeLocal} />
          </label>
        </div>

        <div className="form-grid">
          <label>
            {localized?"预计耗时（分钟）":"Estimate minutes"} <span className="optional-label">{localized?"可选":"Optional"}</span>
            <input type="number" min="0" step="1" inputMode="numeric" value={draft.estimateMinutes} onChange={(event) => set('estimateMinutes', event.target.value)} aria-invalid={Boolean(errors.estimateMinutes)} />
            <FieldError message={errors.estimateMinutes} />
          </label>
          {state.mode === 'edit' ? (
            <label>
              {localized?"剩余耗时（分钟）":"Remaining minutes"} <span className="optional-label">{localized?"可选":"Optional"}</span>
              <input type="number" min="0" step="1" inputMode="numeric" value={draft.remainingMinutes} onChange={(event) => set('remainingMinutes', event.target.value)} aria-invalid={Boolean(errors.remainingMinutes)} />
              <FieldError message={errors.remainingMinutes} />
            </label>
          ) : null}
        </div>

        <div className="form-grid">
          <label>
            {localized?"执行环境":"Execution context"}
            <select value={draft.executionContext} onChange={(event) => set('executionContext', event.target.value)}>
              {EXECUTION_CONTEXTS.map((context) => <option key={context} value={context}>{localized?managementZh[context]||context:context}</option>)}
            </select>
          </label>
          <label>
            {localized?"任务类型":"Task kind"}
            <select value={draft.taskKind} onChange={(event) => set('taskKind', event.target.value)}>
              {TASK_KINDS.map((kind) => <option key={kind} value={kind}>{localized?managementZh[kind]||kind:kind}</option>)}
            </select>
          </label>
        </div>

        {state.mode === 'edit' ? (
          <label>
            {localized?"管理状态":"Management status"}
            <select value={draft.status} onChange={(event) => set('status', event.target.value)} aria-invalid={Boolean(errors.status)}>
              {TASK_MANAGEABLE_STATUSES.map((status) => <option key={status} value={status}>{localized?managementZh[status]||status:status}</option>)}
            </select>
            <FieldError message={errors.status} />
            <span className="field-help">{localized?"完成、受阻等状态通过今日计划的执行操作记录。":"Completion and blocked state are handled by the future execution event flow."}</span>
          </label>
        ) : null}

        <button className="primary-button" type="submit" disabled={busy}>{busy ? (localized?"保存中…":"Saving…") : (localized?"保存任务":"Save Task")}</button>
      </form>
    </section>
  )
}

function ProjectEditor({
  state,
  localized=false,
  busy,
  onSave,
  onClose,
}: {
  state: ProjectEditorState
  localized?: boolean
  busy: boolean
  onSave: (input: ProjectCreateInput | ProjectUpdateInput) => Promise<void>
  onClose: () => void
}) {
  const project = state.mode === 'edit' ? state.project : null
  const [draft, setDraft] = useState<ProjectDraft>({
    title: project?.title ?? '',
    priorityHint: project?.priority_hint ?? '',
    targetDate: project?.target_date ?? '',
    notes: project?.notes ?? '',
    status: project?.status ?? 'active',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (field: keyof ProjectDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }))
    setErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const result = validateProjectDraft(draft, state.mode)
    if (!result.value) {
      setErrors(result.errors)
      return
    }
    setErrors({})
    await onSave(result.value)
  }

  return (
    <section className="management-editor" aria-labelledby="project-editor-title">
      <div className="management-editor-heading">
        <div>
          <p className="page-kicker">{localized?"项目定义":"Project definition"}</p>
          <h2 id="project-editor-title">{state.mode === 'create' ? (localized?"新增项目":"New Project") : (localized?"编辑项目":"Edit Project")}</h2>
        </div>
        <button type="button" className="quiet-button" onClick={onClose} disabled={busy}>{localized?"关闭":"Close"}</button>
      </div>

      <form className="management-form" onSubmit={(event) => void submit(event)} noValidate>
        <label>
          {localized?"名称":"Title"}
          <input value={draft.title} onChange={(event) => set('title', event.target.value)} aria-invalid={Boolean(errors.title)} />
          <FieldError message={errors.title} />
        </label>

        <div className="form-grid">
          <label>
            {localized?"优先级":"Priority"} <span className="optional-label">{localized?"可选":"Optional"}</span>
            <select value={draft.priorityHint} onChange={(event) => set('priorityHint', event.target.value)}>
              <option value="">{localized?"无":"None"}</option>
              {PRIORITY_HINTS.map((priority) => <option key={priority} value={priority}>{localized?managementZh[priority]||priority:priority}</option>)}
            </select>
          </label>
          <label>
            {localized?"目标日期":"Target date"} <span className="optional-label">{localized?"可选":"Optional"}</span>
            <input type="date" value={draft.targetDate} onChange={(event) => set('targetDate', event.target.value)} />
          </label>
        </div>

        <label>
          {localized?"备注":"Notes"} <span className="optional-label">{localized?"可选":"Optional"}</span>
          <textarea rows={3} value={draft.notes} onChange={(event) => set('notes', event.target.value)} />
        </label>

        {state.mode === 'edit' ? (
          <label>
            {localized?"管理状态":"Management status"}
            <select value={draft.status} onChange={(event) => set('status', event.target.value)} aria-invalid={Boolean(errors.status)}>
              {PROJECT_MANAGEABLE_STATUSES.map((status) => <option key={status} value={status}>{localized?managementZh[status]||status:status}</option>)}
            </select>
            <FieldError message={errors.status} />
          </label>
        ) : null}

        <button className="primary-button" type="submit" disabled={busy}>{busy ? (localized?"保存中…":"Saving…") : (localized?"保存项目":"Save Project")}</button>
      </form>
    </section>
  )
}

function TaskCard({ task, project, busy, onEdit, onCancel,localized=false,now }: { task: Task; project?: Project; busy: boolean; onEdit: () => void; onCancel: () => void;localized?:boolean;now:number }) {
  const due = localized?jstDateTime(task.due_at):formatLocalDateTime(task.due_at)
  const ended=terminal(task.status),late=overdue(task.status,task.due_at,now)
  const editable=TASK_MANAGEABLE_STATUSES.some(s=>s===task.status)
  return (
    <article className="management-card" data-lifecycle={localized?(ended?'history':late?'overdue':'open'):undefined}>
      <div className="management-card-heading">
        <div>
          <h3 title={task.title}>{task.title}</h3>
          <p>{project?.title ?? (localized?"未关联项目":"No Project")}</p>
        </div>
        <div className="management-status-stack">{localized&&late&&<span className="status-chip overdue">已逾期</span>}<span className={`status-chip ${task.status === 'cancelled' ? 'cancelled' : ''}`}>{localized?managementZh[task.status]||task.status:task.status}</span></div>
      </div>
      <div className="metadata-row">
        {due ? <span>{localized?'截止':'Due'} {due}</span> : null}
        {task.estimate_minutes !== null ? <span>{task.estimate_minutes} {localized?'分钟':'min'}</span> : null}
        {task.priority_hint ? <span>{localized?managementZh[task.priority_hint]||task.priority_hint:task.priority_hint}</span> : null}
      </div>
      {localized&&!ended&&!editable&&<p className="management-history-note">受阻等执行状态请在每日计划中处理。</p>}
      {task.description ? (localized?<details className="management-description"><summary>查看说明</summary><p className="card-description">{task.description}</p></details>:<p className="card-description">{task.description}</p>) : null}
      {localized&&ended?<p className="management-history-note">历史记录 · 只读</p>:<div className="card-actions">
        <button type="button" className="quiet-button" onClick={onEdit} disabled={busy || task.status === 'cancelled'||localized&&!editable}>{localized?"编辑":"Edit"}</button>
        <button type="button" className="danger-button" onClick={onCancel} disabled={busy || task.status === 'cancelled'}>{localized?"取消任务":"Cancel"}</button>
      </div>}
    </article>
  )
}

function ProjectCard({ project, busy, onEdit, onCancel,localized=false,now }: { project: Project; busy: boolean; onEdit: () => void; onCancel: () => void;localized?:boolean;now:number }) {
  const ended=terminal(project.status),late=overdue(project.status,project.target_date,now,true)
  return (
    <article className="management-card" data-lifecycle={localized?(ended?'history':late?'overdue':'open'):undefined}>
      <div className="management-card-heading">
        <div>
          <h3 title={project.title}>{project.title}</h3>
          <p>{project.target_date ? (localized?'目标日期 '+project.target_date:`Target ${project.target_date}`) : (localized?"未设目标日期":"No target date")}</p>
        </div>
        <div className="management-status-stack">{localized&&late&&<span className="status-chip overdue">已逾期</span>}<span className={`status-chip ${project.status === 'cancelled' ? 'cancelled' : ''}`}>{localized?managementZh[project.status]||project.status:project.status}</span></div>
      </div>
      <div className="metadata-row">{project.priority_hint ? <span>{localized?managementZh[project.priority_hint]||project.priority_hint:project.priority_hint}</span> : <span>{localized?"无优先级":"No priority"}</span>}</div>
      {project.notes ? (localized?<details className="management-description"><summary>查看备注</summary><p className="card-description">{project.notes}</p></details>:<p className="card-description">{project.notes}</p>) : null}
      {localized&&project.status==='cancelled'?<p className="management-history-note">历史记录 · 只读</p>:localized&&ended?<div className="card-actions"><button type="button" className="quiet-button" onClick={onEdit} disabled={busy}>编辑 / 重新开启项目</button></div>:<div className="card-actions">
        <button type="button" className="quiet-button" onClick={onEdit} disabled={busy || project.status === 'cancelled'}>{localized?"编辑":"Edit"}</button>
        <button type="button" className="danger-button" onClick={onCancel} disabled={busy || project.status === 'cancelled'}>{localized?"取消项目":"Cancel"}</button>
      </div>}
    </article>
  )
}

export function TasksPage({ userId, online, repositories, initialCreate,initialSurface,initialSearch='',initialTargetId='',fixedSurface=false,localized=false }: TasksPageProps) {
  const queryClient = useQueryClient()
  const [targetId,setTargetId]=useState(initialTargetId)
  const [searchBySurface,setSearchBySurface]=useState({tasks:initialSurface==='tasks'?initialSearch:'',projects:initialSurface==='projects'?initialSearch:''})
  const [statusBySurface,setStatusBySurface]=useState<{tasks:string;projects:string}>({tasks:'open',projects:'open'})
  const [now,setNow]=useState(()=>Date.now())
  useEffect(()=>{const refresh=()=>setNow(Date.now());const timer=window.setInterval(refresh,60000);window.addEventListener('focus',refresh);return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh)}},[])
  const [sortBy,setSortBy]=useState<'deadline'|'recent'|'priority'>('deadline')
  const [projectFilter,setProjectFilter]=useState('')
  const [surface, setSurface] = useState<Surface>(initialSurface??(initialCreate==='project'?'projects':'tasks'))
  const [taskEditor, setTaskEditor] = useState<TaskEditorState | null>(initialCreate==='task'?{mode:'create'}:null)
  const [projectEditor, setProjectEditor] = useState<ProjectEditorState | null>(initialCreate==='project'?{mode:'create'}:null)
  const [actionMessage, setActionMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null)

  const resolvedRepositories = useMemo<ManagementRepositories | null>(() => {
    if (repositories) return repositories
    if (!supabase) return null
    return {
      tasks: createTaskRepository(supabase, userId),
      projects: createProjectRepository(supabase, userId),
    }
  }, [repositories, userId])

  const taskQuery = useQuery({
    queryKey: managementQueryKeys.tasks(userId),
    queryFn: () => {
      if (!resolvedRepositories) throw new Error('Supabase is not configured.')
      return resolvedRepositories.tasks.list()
    },
  })

  const projectQuery = useQuery({
    queryKey: managementQueryKeys.projects(userId),
    queryFn: () => {
      if (!resolvedRepositories) throw new Error('Supabase is not configured.')
      return resolvedRepositories.projects.list()
    },
  })

  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: managementQueryKeys.tasks(userId) })
  const invalidateProjects = () => queryClient.invalidateQueries({ queryKey: managementQueryKeys.projects(userId) })

  const createTask = useMutation({ mutationFn: (input: TaskCreateInput) => resolvedRepositories!.tasks.create(input) })
  const updateTask = useMutation({ mutationFn: ({ id, input }: { id: string; input: TaskUpdateInput }) => resolvedRepositories!.tasks.update(id, input) })
  const cancelTask = useMutation({ mutationFn: (id: string) => resolvedRepositories!.tasks.cancel(id) })
  const createProject = useMutation({ mutationFn: (input: ProjectCreateInput) => resolvedRepositories!.projects.create(input) })
  const updateProject = useMutation({ mutationFn: ({ id, input }: { id: string; input: ProjectUpdateInput }) => resolvedRepositories!.projects.update(id, input) })
  const cancelProject = useMutation({ mutationFn: (id: string) => resolvedRepositories!.projects.cancel(id) })

  const busy = [createTask, updateTask, cancelTask, createProject, updateProject, cancelProject].some((mutation) => mutation.isPending)
  const projects = useMemo(() => projectQuery.data ?? [], [projectQuery.data])
  const assignableProjects = projects.filter(isAssignableProject)
  const projectById = useMemo(() => new Map(projects.map((project) => [project.id, project])), [projects])

  const search=searchBySurface[surface].trim().toLocaleLowerCase()
  const statusFilter=statusBySurface[surface]
  const isMatchingStatus=(status:string,due:string|null,dateOnly=false)=>statusFilter==='all'||(statusFilter==='open'?!terminal(status):statusFilter==='history'?terminal(status):statusFilter==='overdue'?overdue(status,due,now,dateOnly):status===statusFilter)
  const match=(...values:(string|null|undefined)[])=>!search||values.some(value=>value?.toLocaleLowerCase().includes(search))
  const rank=(value:string|null)=>(({critical:0,high:1,normal:2,low:3} as Record<string,number>)[value||'']??4)
  const dateRank=(value:string|null)=>{const time=value?Date.parse(value):NaN;return Number.isFinite(time)?time:Number.POSITIVE_INFINITY}
  const compare=(a:{priority_hint:string|null;updated_at:string},b:{priority_hint:string|null;updated_at:string},dateA:string|null,dateB:string|null)=>{
    if(sortBy==='recent')return Date.parse(b.updated_at)-Date.parse(a.updated_at)
    const priority=rank(a.priority_hint)-rank(b.priority_hint),deadline=dateRank(dateA)-dateRank(dateB)
    return sortBy==='priority'?priority||deadline||Date.parse(b.updated_at)-Date.parse(a.updated_at):deadline||priority||Date.parse(b.updated_at)-Date.parse(a.updated_at)
  }
  const tasks=taskQuery.data??[]
  const displayedTasks=targetId&&surface==='tasks'?tasks.filter(task=>task.id===targetId):localized?tasks.filter(task=>isMatchingStatus(task.status,task.due_at)&&match(task.title,task.description,task.project_id?projectById.get(task.project_id)?.title:null)&&(!projectFilter||(projectFilter==='unassigned'?!task.project_id:task.project_id===projectFilter))).sort((a,b)=>compare(a,b,a.due_at,b.due_at)):tasks
  const displayedProjects=targetId&&surface==='projects'?projects.filter(project=>project.id===targetId):localized?projects.filter(project=>isMatchingStatus(project.status,project.target_date,true)&&match(project.title,project.notes)).sort((a,b)=>compare(a,b,a.target_date,b.target_date)):projects
  const visibleCount=surface==='tasks'?displayedTasks.length:displayedProjects.length
  const totalCount=surface==='tasks'?tasks.length:projects.length
  const currentRows=surface==='tasks'?tasks.map(t=>({status:t.status,due:t.due_at})):projects.map(p=>({status:p.status,due:p.target_date}))
  const counts={open:currentRows.filter(r=>!terminal(r.status)).length,overdue:currentRows.filter(r=>overdue(r.status,r.due,now,surface==='projects')).length,history:currentRows.filter(r=>terminal(r.status)).length}
  const changeStatus=(status:string)=>setStatusBySurface(old=>({...old,[surface]:status}))
  const clearFilters=()=>{setTargetId('');setSearchBySurface(old=>({...old,[surface]:''}));changeStatus('open');setSortBy('deadline');if(surface==='tasks')setProjectFilter('')}
  const requireConnection = () => {
    if (online) return true
    setActionMessage({ kind: 'error', text: (localized?"请联网保存修改；离线未写入。":"Connect to the internet to save changes. Nothing was saved offline.") })
    return false
  }

  const handleTaskSave = async (input: TaskCreateInput | TaskUpdateInput) => {
    if (!requireConnection()) return
    try {
      if (taskEditor?.mode === 'edit') await updateTask.mutateAsync({ id: taskEditor.task.id, input: input as TaskUpdateInput })
      else await createTask.mutateAsync(input as TaskCreateInput)
      await invalidateTasks()
      if(localized&&taskEditor?.mode==='create')clearFilters()
      setTaskEditor(null)
      setActionMessage({ kind: 'success', text: (localized?"任务已保存。":"Task saved from the server.") })
    } catch (error) {
      setActionMessage({ kind: 'error', text: `Task was not saved: ${errorMessage(error)}` })
    }
  }

  const handleProjectSave = async (input: ProjectCreateInput | ProjectUpdateInput) => {
    if (!requireConnection()) return
    try {
      if (projectEditor?.mode === 'edit') await updateProject.mutateAsync({ id: projectEditor.project.id, input: input as ProjectUpdateInput })
      else await createProject.mutateAsync(input as ProjectCreateInput)
      await invalidateProjects()
      if(localized&&projectEditor?.mode==='create')clearFilters()
      setProjectEditor(null)
      setActionMessage({ kind: 'success', text: (localized?"项目已保存。":"Project saved from the server.") })
    } catch (error) {
      setActionMessage({ kind: 'error', text: `Project was not saved: ${errorMessage(error)}` })
    }
  }

  const handleTaskCancel = async (task: Task) => {
    if (!requireConnection()) return
    if (!window.confirm(localized?'确认取消任务「'+task.title+'」？历史记录仍会保留。':`Cancel task “${task.title}”? The task will stay in history.`)) return
    try {
      await cancelTask.mutateAsync(task.id)
      await invalidateTasks()
      setActionMessage({ kind: 'success', text: (localized?"任务已取消，历史保留。":"Task cancelled. The record was kept.") })
    } catch (error) {
      setActionMessage({ kind: 'error', text: `Task was not cancelled: ${errorMessage(error)}` })
    }
  }

  const handleProjectCancel = async (project: Project) => {
    if (!requireConnection()) return
    if (!window.confirm(localized?'确认取消项目「'+project.title+'」？历史记录仍会保留。':`Cancel project “${project.title}”? The project will stay in history.`)) return
    try {
      await cancelProject.mutateAsync(project.id)
      await invalidateProjects()
      setActionMessage({ kind: 'success', text: (localized?"项目已取消，历史保留。":"Project cancelled. The record was kept.") })
    } catch (error) {
      setActionMessage({ kind: 'error', text: `Project was not cancelled: ${errorMessage(error)}` })
    }
  }

  return (
    <section className={localized?"page-stack or-project-workbench":"page-stack"} aria-labelledby="tasks-title">
      <header className="page-heading management-page-heading">
        <div>
          <p className="page-kicker">{localized?"任务管理":"Management"}</p>
          <h1 id="tasks-title">{localized?"任务工作台":"Tasks"}</h1>
          <p className="page-summary">{localized?"定义与管理事项；完成操作通过每日计划记录。":"Manage work and projects here. Record execution from Today."}</p>
        </div>
        <button className="primary-button compact" type="button" onClick={() => surface === 'tasks' ? setTaskEditor({ mode: 'create' }) : setProjectEditor({ mode: 'create' })}>
          {surface === 'tasks' ? (localized?"新增任务":"New Task") : (localized?"新增项目":"New Project")}
        </button>
      </header>

      {!fixedSurface&&<div className="segment-control" role="tablist" aria-label={localized?'任务与项目':'Task management sections'}>
        <button type="button" role="tab" aria-selected={surface === 'tasks'} onClick={() => { setSurface('tasks'); setProjectEditor(null);setActionMessage(null) }}>{localized?"任务":"Tasks"}</button>
        <button type="button" role="tab" aria-selected={surface === 'projects'} onClick={() => { setSurface('projects'); setTaskEditor(null);setActionMessage(null) }}>{localized?"项目":"Projects"}</button>
      </div>}

      {!online ? <p className="offline-note" role="status">{localized?"离线时仅显示已读取的数据；编辑需要联网。":"Offline view: loaded in-memory data can remain visible, but edits require a connection."}</p> : null}
      {actionMessage ? <p className={`management-message ${actionMessage.kind}`} role={actionMessage.kind === 'error' ? 'alert' : 'status'}>{actionMessage.text}</p> : null}

      {surface === 'tasks' && taskEditor ? <TaskEditor localized={localized} key={taskEditor.mode === 'edit' ? taskEditor.task.id : 'new-task'} state={taskEditor} projects={assignableProjects} busy={busy} onSave={handleTaskSave} onClose={() => setTaskEditor(null)} /> : null}
      {surface === 'projects' && projectEditor ? <ProjectEditor localized={localized} key={projectEditor.mode === 'edit' ? projectEditor.project.id : 'new-project'} state={projectEditor} busy={busy} onSave={handleProjectSave} onClose={() => setProjectEditor(null)} /> : null}

      {localized&&targetId&&<section className="or-native-management-filters" aria-label="精确定位"><div className="or-management-filter-count"><small role="status">按唯一 ID 定位{surface==='tasks'?'任务':'项目'} · 显示 {visibleCount} 项</small><button type="button" onClick={clearFilters}>查看全部未结束事项</button></div></section>}
      {localized&&!targetId&&<><div className="or-management-lifecycle" role="group" aria-label="任务生命周期">{([{key:'open',title:'未结束'},{key:'overdue',title:'已逾期'},{key:'history',title:'历史记录'}] as const).map(x=><button key={x.key} type="button" aria-pressed={statusFilter===x.key} data-lifecycle={x.key} onClick={()=>changeStatus(x.key)}><span>{x.title}</span><b>{counts[x.key]}</b></button>)}</div><section className="or-native-management-filters" aria-label="筛选任务与项目">
        <label><span>搜索{surface==='tasks'?'任务':'项目'}</span><input type="search" aria-label="搜索当前列表" placeholder={surface==='tasks'?'名称、说明或项目…':'名称或备注…'} value={searchBySurface[surface]} onChange={e=>setSearchBySurface(old=>({...old,[surface]:e.target.value}))}/></label>
        <div className="or-management-filter-grid">
          <label>状态<select aria-label="筛选状态" value={statusFilter} onChange={e=>setStatusBySurface(old=>({...old,[surface]:e.target.value}))}><option value="open">未结束</option><option value="overdue">已逾期</option><option value="history">历史记录</option><option value="all">全部（含历史）</option>{Array.from(new Set<string>(surface==='tasks'?[...TASK_MANAGEABLE_STATUSES,...tasks.map(task=>task.status),'done','cancelled']:[...PROJECT_MANAGEABLE_STATUSES,...projects.map(project=>project.status),'cancelled'])).map(status=><option key={status} value={status}>{managementZh[status]||status}</option>)}</select></label>
          <label>排序<select aria-label="列表排序" value={sortBy} onChange={e=>setSortBy(e.target.value as typeof sortBy)}><option value="deadline">截止日期优先</option><option value="priority">优先级优先</option><option value="recent">最近修改</option></select></label>
          {surface==='tasks'&&<label>所属项目<select aria-label="筛选所属项目" value={projectFilter} onChange={e=>setProjectFilter(e.target.value)}><option value="">全部项目</option><option value="unassigned">未关联项目</option>{projects.map(project=><option key={project.id} value={project.id}>{project.title}</option>)}</select></label>}
        </div>
        <div className="or-management-filter-count"><small>显示 {visibleCount}/{totalCount} 项 · 筛选不修改数据</small><button type="button" onClick={clearFilters}>重置筛选</button></div>
      </section></>}
      {surface === 'tasks' ? (
        taskQuery.isPending || projectQuery.isPending ? (
          <section className="state-card" aria-live="polite"><strong>{localized?"读取任务…":"Loading tasks…"}</strong><p>{localized?"正在读取当前数据。":"Reading your current TaskRing data."}</p></section>
        ) : taskQuery.isError || projectQuery.isError ? (
          <section className="state-card error-state" role="alert"><strong>{localized?"无法读取任务。":"Could not load tasks."}</strong><p>{errorMessage(taskQuery.error ?? projectQuery.error)}</p><button className="quiet-button" type="button" onClick={() => { void taskQuery.refetch(); void projectQuery.refetch() }}>{localized?"重试":"Retry"}</button></section>
        ) : taskQuery.data.length === 0 ? (
          <section className="state-card empty-state" aria-label="Tasks empty state"><strong>{localized?"暂无任务。":"No tasks yet."}</strong><p>{localized?"有待办事项时可新增任务。":"Create a task definition when you have something to manage."}</p></section>
        ) : displayedTasks.length===0 ? (
          <section className="state-card empty-state"><strong>{targetId?'目标任务已不存在或当前不可读取。':'没有符合筛选的任务。'}</strong><button type="button" onClick={clearFilters}>返回未结束任务</button></section>
        ) : (
          <div className="management-list" aria-label={localized?'任务列表':'Task list'}>{displayedTasks.map((task) => <TaskCard localized={localized} now={now} key={task.id} task={task} project={task.project_id ? projectById.get(task.project_id) : undefined} busy={busy} onEdit={() => setTaskEditor({ mode: 'edit', task })} onCancel={() => void handleTaskCancel(task)} />)}</div>
        )
      ) : (
        projectQuery.isPending ? (
          <section className="state-card" aria-live="polite"><strong>{localized?"读取项目…":"Loading projects…"}</strong><p>{localized?"正在读取当前数据。":"Reading your current TaskRing data."}</p></section>
        ) : projectQuery.isError ? (
          <section className="state-card error-state" role="alert"><strong>{localized?"无法读取项目。":"Could not load projects."}</strong><p>{errorMessage(projectQuery.error)}</p><button className="quiet-button" type="button" onClick={() => void projectQuery.refetch()}>{localized?"重试":"Retry"}</button></section>
        ) : projectQuery.data.length === 0 ? (
          <section className="state-card empty-state" aria-label="Projects empty state"><strong>{localized?"暂无项目。":"No projects yet."}</strong><p>{localized?"项目用于组织相关任务。":"Projects are optional containers for related tasks."}</p></section>
        ) : displayedProjects.length===0 ? (
          <section className="state-card empty-state"><strong>{targetId?'目标项目已不存在或当前不可读取。':'没有符合筛选的项目。'}</strong><button type="button" onClick={clearFilters}>返回未结束项目</button></section>
        ) : (
          <div className="management-list" aria-label={localized?'项目列表':'Project list'}>{displayedProjects.map((project) => <ProjectCard localized={localized} now={now} key={project.id} project={project} busy={busy} onEdit={() => setProjectEditor({ mode: 'edit', project })} onCancel={() => void handleProjectCancel(project)} />)}</div>
        )
      )}
    </section>
  )
}
