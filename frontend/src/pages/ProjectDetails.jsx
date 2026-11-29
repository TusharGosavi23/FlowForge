
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Circle,
  Plus,
  FolderKanban,
  Trash2,
  Loader2,
  Pencil,
  Save,
  X,
  AlertTriangle,
} from 'lucide-react';

import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';
import TaskComments from '../components/layout/TaskComments';
import ActivityTimeline from '../components/layout/ActivityTimeline';

const AUTH_URL = 'http://localhost:8080';

function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);

  const [newTask, setNewTask] = useState('');
  const [newTaskAssignee, setNewTaskAssignee] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState('MEDIUM');
  const [newTaskDueDate, setNewTaskDueDate] = useState('');

  const [assigneeDrafts, setAssigneeDrafts] = useState({});
  const [editDrafts, setEditDrafts] = useState({});
  const [editingTaskId, setEditingTaskId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [usersLoading, setUsersLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    loadProjectData();
    loadUsers();
  }, [projectId]);

  async function loadProjectData() {
    setLoading(true);
    setError('');

    try {
      const [projects, projectTasks] = await Promise.all([
        projectService.getAll(),
        taskService.getByProject(projectId),
      ]);

      const selectedProject = projects.find(
        (item) => String(item.id) === projectId
      );

      setProject(selectedProject || null);
      setTasks(projectTasks || []);
    } catch (err) {
      setError(err.message || 'Failed to load project data.');
    } finally {
      setLoading(false);
    }
  }

  async function loadUsers() {
    setUsersLoading(true);

    try {
      const token = localStorage.getItem('token');

      const response = await fetch(`${AUTH_URL}/api/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Unable to load registered users.');
      }

      const userData = await response.json();
      setUsers(userData || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setUsersLoading(false);
    }
  }

  async function addTask(e) {
    e.preventDefault();

    if (!newTask.trim()) return;

    setSaving(true);
    setError('');

    try {
      const createdTask = await taskService.create(projectId, {
        title: newTask.trim(),
        description: '',
        status: 'TODO',
        priority: newTaskPriority,
        assignedToEmail: newTaskAssignee,
        dueDate: newTaskDueDate || null,
      });

      setTasks((previous) => [...previous, createdTask]);
      setNewTask('');
      setNewTaskAssignee('');
      setNewTaskPriority('MEDIUM');
      setNewTaskDueDate('');
    } catch (err) {
      setError(err.message || 'Failed to create task.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleTask(task) {
    const newStatus =
      task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';

    setError('');

    try {
      const updatedTask = await taskService.update(task.id, {
        ...task,
        status: newStatus,
      });

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? updatedTask : item
        )
      );
    } catch (err) {
      setError(err.message || 'Failed to update task.');
    }
  }

  async function deleteTask(taskId) {
    setError('');

    try {
      await taskService.delete(taskId);

      setTasks((previous) =>
        previous.filter((task) => task.id !== taskId)
      );
    } catch (err) {
      setError(err.message || 'Failed to delete task.');
    }
  }

  async function saveAssignee(task) {
    const email =
      assigneeDrafts[task.id] !== undefined
        ? assigneeDrafts[task.id]
        : task.assignedToEmail || '';

    setError('');

    try {
      const updatedTask = await taskService.update(task.id, {
        ...task,
        assignedToEmail: email,
      });

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? updatedTask : item
        )
      );

      setAssigneeDrafts((previous) => {
        const next = { ...previous };
        delete next[task.id];
        return next;
      });
    } catch (err) {
      setError(err.message || 'Failed to update assignee.');
    }
  }

  function startEditing(task) {
    setEditingTaskId(task.id);

    setEditDrafts((previous) => ({
      ...previous,
      [task.id]: {
        title: task.title || '',
        description: task.description || '',
        priority: task.priority || 'MEDIUM',
        dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '',
      },
    }));
  }

  function cancelEditing(taskId) {
    setEditingTaskId(null);

    setEditDrafts((previous) => {
      const next = { ...previous };
      delete next[taskId];
      return next;
    });
  }

  function updateEditDraft(taskId, field, value) {
    setEditDrafts((previous) => ({
      ...previous,
      [taskId]: {
        ...previous[taskId],
        [field]: value,
      },
    }));
  }

  async function saveTaskDetails(task) {
    const draft = editDrafts[task.id];

    if (!draft || !draft.title.trim()) {
      setError('Task title cannot be empty.');
      return;
    }

    setError('');

    try {
      const updatedTask = await taskService.update(task.id, {
        ...task,
        title: draft.title.trim(),
        description: draft.description,
        priority: draft.priority,
        dueDate: draft.dueDate || null,
      });

      setTasks((previous) =>
        previous.map((item) =>
          item.id === task.id ? updatedTask : item
        )
      );

      cancelEditing(task.id);
    } catch (err) {
      setError(err.message || 'Failed to update task details.');
    }
  }

  const today = new Date().toLocaleDateString('en-CA');

  function isOverdue(task) {
    return (
      task.dueDate &&
      String(task.dueDate).slice(0, 10) < today &&
      task.status !== 'COMPLETED'
    );
  }

  function priorityStyle(priority) {
    switch (priority) {
      case 'HIGH':
        return 'bg-red-100 text-red-700';
      case 'LOW':
        return 'bg-green-100 text-green-700';
      default:
        return 'bg-amber-100 text-amber-700';
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="animate-spin text-blue-600" size={30} />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="rounded-xl bg-white p-8 text-center shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">
          Project not found
        </h2>

        <button
          onClick={() => navigate('/projects')}
          className="mt-4 text-blue-600 hover:underline"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  const completedTasks = tasks.filter(
    (task) => task.status === 'COMPLETED'
  ).length;

  const pendingTasks = tasks.length - completedTasks;

  const progress =
    tasks.length === 0
      ? 0
      : Math.round((completedTasks / tasks.length) * 100);

  return (
    <div className="space-y-6">

      {/* Back Button */}
      <button
        onClick={() => navigate('/projects')}
        className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft size={18} />
        Back to Projects
      </button>

      {/* Project Overview */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-3 flex items-center gap-2 text-sm text-blue-600">
              <FolderKanban size={18} />
              Project Overview
            </div>

            <h1 className="text-2xl font-bold text-slate-900">
              {project.name}
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-slate-500">
              {project.description || 'No project description available.'}
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            {project.status}
          </span>
        </div>

        <div className="mt-8 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-400">Priority</p>
            <p className="mt-1 font-semibold text-slate-800">
              {project.priority || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Deadline</p>
            <p className="mt-1 flex items-center gap-2 font-semibold text-slate-800">
              <CalendarDays size={16} />
              {project.deadline || 'Not specified'}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-400">Project Progress</p>
            <p className="mt-1 font-semibold text-slate-800">
              {progress}%
            </p>

            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Task Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total Tasks</p>
          <p className="mt-2 text-2xl font-bold">{tasks.length}</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Completed Tasks</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {completedTasks}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Pending Tasks</p>
          <p className="mt-2 text-2xl font-bold text-orange-500">
            {pendingTasks}
          </p>
        </div>
      </div>

      {/* Task Management */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5">
          <h2 className="text-lg font-bold text-slate-900">
            Project Tasks
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Manage tasks associated with this project.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* Create Task */}
        <form onSubmit={addTask} className="mb-6 space-y-3">
          <input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Enter a new task..."
            className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value)}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="LOW">Low Priority</option>
              <option value="MEDIUM">Medium Priority</option>
              <option value="HIGH">High Priority</option>
            </select>

            <input
              type="date"
              value={newTaskDueDate}
              onChange={(e) => setNewTaskDueDate(e.target.value)}
              min={today}
              className="rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          {/* New Task Assignee Dropdown */}
          <select
            value={newTaskAssignee}
            onChange={(e) => setNewTaskAssignee(e.target.value)}
            disabled={usersLoading}
            className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          >
            <option value="">
              {usersLoading ? 'Loading users...' : 'Unassigned'}
            </option>

            {users.map((user) => (
              <option key={user.email} value={user.email}>
                {user.username} ({user.email})
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={saving || !newTask.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Plus size={17} />
            )}
            Add Task
          </button>
        </form>

        {/* Tasks */}
        <div className="space-y-5">
          {tasks.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              No tasks added yet. Create your first task above.
            </div>
          ) : (
            tasks.map((task) => {
              const isCompleted = task.status === 'COMPLETED';
              const overdue = isOverdue(task);
              const isEditing = editingTaskId === task.id;

              const currentDraft =
                assigneeDrafts[task.id] !== undefined
                  ? assigneeDrafts[task.id]
                  : task.assignedToEmail || '';

              const existingEmail = task.assignedToEmail || '';

              const emailExists = users.some(
                (user) =>
                  user.email?.toLowerCase() ===
                  existingEmail.toLowerCase()
              );

              const draft = editDrafts[task.id];

              return (
                <div
                  key={task.id}
                  className={`rounded-xl border p-4 transition ${
                    overdue
                      ? 'border-red-200 bg-red-50/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {/* Task Header */}
                  <div className="flex items-start justify-between gap-3">
                    <button
                      onClick={() => toggleTask(task)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="mt-0.5 shrink-0 text-green-500" />
                      ) : (
                        <Circle className="mt-0.5 shrink-0 text-slate-400" />
                      )}

                      <span
                        className={`break-words text-sm font-medium ${
                          isCompleted
                            ? 'text-slate-400 line-through'
                            : 'text-slate-800'
                        }`}
                      >
                        {task.title}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {!isEditing && (
                        <button
                          onClick={() => startEditing(task)}
                          title="Edit task"
                          className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600"
                        >
                          <Pencil size={16} />
                        </button>
                      )}

                      <button
                        onClick={() => deleteTask(task.id)}
                        title="Delete task"
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Priority, Status & Deadline */}
                  {!isEditing && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 pl-8">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyle(
                          task.priority
                        )}`}
                      >
                        {task.priority || 'MEDIUM'}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs ${
                          isCompleted
                            ? 'bg-green-50 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {isCompleted ? 'Completed' : 'To Do'}
                      </span>

                      {task.dueDate && (
                        <span
                          className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs ${
                            overdue
                              ? 'bg-red-100 font-medium text-red-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {overdue ? (
                            <AlertTriangle size={13} />
                          ) : (
                            <CalendarDays size={13} />
                          )}
                          {overdue ? 'Overdue: ' : 'Due: '}
                          {String(task.dueDate).slice(0, 10)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Edit Task Form */}
                  {isEditing && draft && (
                    <div className="mt-4 space-y-3 rounded-lg bg-slate-50 p-4">
                      <input
                        value={draft.title}
                        onChange={(e) =>
                          updateEditDraft(
                            task.id,
                            'title',
                            e.target.value
                          )
                        }
                        placeholder="Task title"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />

                      <textarea
                        value={draft.description}
                        onChange={(e) =>
                          updateEditDraft(
                            task.id,
                            'description',
                            e.target.value
                          )
                        }
                        placeholder="Task description..."
                        rows={3}
                        className="w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                      />

                      <div className="grid gap-3 sm:grid-cols-2">
                        <select
                          value={draft.priority}
                          onChange={(e) =>
                            updateEditDraft(
                              task.id,
                              'priority',
                              e.target.value
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                          <option value="LOW">Low Priority</option>
                          <option value="MEDIUM">Medium Priority</option>
                          <option value="HIGH">High Priority</option>
                        </select>

                        <input
                          type="date"
                          value={draft.dueDate}
                          onChange={(e) =>
                            updateEditDraft(
                              task.id,
                              'dueDate',
                              e.target.value
                            )
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        />
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => saveTaskDetails(task)}
                          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                        >
                          <Save size={16} />
                          Save Changes
                        </button>

                        <button
                          onClick={() => cancelEditing(task.id)}
                          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
                        >
                          <X size={16} />
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Task Assignment Dropdown */}
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <div className="flex flex-col gap-2 sm:flex-row">
                      <select
                        value={currentDraft}
                        onChange={(e) =>
                          setAssigneeDrafts((previous) => ({
                            ...previous,
                            [task.id]: e.target.value,
                          }))
                        }
                        disabled={usersLoading}
                        className="min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500"
                      >
                        <option value="">Unassigned</option>

                        {!emailExists && existingEmail && (
                          <option value={existingEmail}>
                            {existingEmail} (Existing assignment)
                          </option>
                        )}

                        {users.map((user) => (
                          <option key={user.email} value={user.email}>
                            {user.username} ({user.email})
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => saveAssignee(task)}
                        disabled={usersLoading}
                        className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
                      >
                        Save Assignee
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      <span className="font-medium">Assigned to:</span>{' '}
                      {task.assignedToEmail || 'Unassigned'}
                    </p>
                  </div>

                  {/* Task Comments */}
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <TaskComments taskId={task.id} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Activity History */}
      <ActivityTimeline projectId={projectId} />
    </div>
  );
}

export default ProjectDetails;
