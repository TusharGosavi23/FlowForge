
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FolderKanban,
  CheckCircle2,
  Clock3,
  AlertCircle,
  ArrowUpRight,
  ListTodo,
  Loader2,
  RefreshCw,
} from 'lucide-react';

import { projectService } from '../services/projectService';
import { taskService } from '../services/taskService';

function Dashboard() {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError('');

    try {
      const projectData = await projectService.getAll();
      const safeProjects = projectData || [];

      const taskResults = await Promise.all(
        safeProjects.map((project) =>
          taskService.getByProject(project.id)
        )
      );

      const allTasks = taskResults.flatMap((result) => result || []);

      setProjects(safeProjects);
      setTasks(allTasks);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }

  const today = (() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  })();

  const completedTasks = tasks.filter(
    (task) => task.status === 'COMPLETED'
  );

  const inProgressTasks = tasks.filter(
    (task) => task.status === 'IN_PROGRESS'
  );

  const todoTasks = tasks.filter(
    (task) => task.status === 'TODO'
  );

  const overdueTasks = tasks.filter(
    (task) =>
      task.dueDate &&
      String(task.dueDate).slice(0, 10) < today &&
      task.status !== 'COMPLETED'
  );

  const highPriorityTasks = tasks.filter(
    (task) => task.priority === 'HIGH'
  );

  const mediumPriorityTasks = tasks.filter(
    (task) => task.priority === 'MEDIUM'
  );

  const lowPriorityTasks = tasks.filter(
    (task) => task.priority === 'LOW'
  );

  const completionRate =
    tasks.length === 0
      ? 0
      : Math.round((completedTasks.length / tasks.length) * 100);

  const stats = [
    {
      title: 'Total Projects',
      value: projects.length,
      subtitle: `${projects.length} projects created`,
      icon: FolderKanban,
      color: 'bg-blue-100 text-blue-600',
    },
    {
      title: 'Total Tasks',
      value: tasks.length,
      subtitle: `${completedTasks.length} completed`,
      icon: ListTodo,
      color: 'bg-green-100 text-green-600',
    },
    {
      title: 'In Progress',
      value: inProgressTasks.length,
      subtitle: `${todoTasks.length} awaiting start`,
      icon: Clock3,
      color: 'bg-orange-100 text-orange-600',
    },
    {
      title: 'Overdue Tasks',
      value: overdueTasks.length,
      subtitle: 'Requires attention',
      icon: AlertCircle,
      color: 'bg-red-100 text-red-600',
    },
  ];

  const statusData = [
    { label: 'To Do', count: todoTasks.length, color: 'bg-slate-400' },
    {
      label: 'In Progress',
      count: inProgressTasks.length,
      color: 'bg-blue-600',
    },
    {
      label: 'Completed',
      count: completedTasks.length,
      color: 'bg-green-500',
    },
  ];

  const priorityData = [
    {
      label: 'High',
      count: highPriorityTasks.length,
      color: 'bg-red-500',
      text: 'text-red-600',
    },
    {
      label: 'Medium',
      count: mediumPriorityTasks.length,
      color: 'bg-amber-500',
      text: 'text-amber-600',
    },
    {
      label: 'Low',
      count: lowPriorityTasks.length,
      color: 'bg-green-500',
      text: 'text-green-600',
    },
  ];

  function getProjectProgress(projectId) {
    const projectTasks = tasks.filter(
      (task) => String(task.projectId) === String(projectId)
    );

    if (projectTasks.length === 0) return 0;

    const completed = projectTasks.filter(
      (task) => task.status === 'COMPLETED'
    ).length;

    return Math.round((completed / projectTasks.length) * 100);
  }

  function getProjectTaskCount(projectId) {
    return tasks.filter(
      (task) => String(task.projectId) === String(projectId)
    ).length;
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24">
        <Loader2 size={35} className="animate-spin text-blue-600" />
        <p className="mt-3 text-sm text-slate-500">
          Loading dashboard analytics...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Overview
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Track your projects and team performance.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadDashboard}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            onClick={() => navigate('/projects')}
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
          >
            + Create Project
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div className={`rounded-lg p-3 ${stat.color}`}>
                  <Icon size={22} />
                </div>
              </div>

              <p className="mt-5 text-sm text-slate-500">
                {stat.title}
              </p>

              <h2 className="mt-1 text-3xl font-bold text-slate-800">
                {stat.value}
              </h2>

              <p className="mt-2 text-xs text-slate-500">
                {stat.subtitle}
              </p>
            </div>
          );
        })}
      </div>

      {/* Completion Overview */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Completion Rate */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-800">
            Overall Completion
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Completed tasks across all projects
          </p>

          <div className="mt-6 flex items-center justify-center">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#2563eb ${completionRate * 3.6}deg, #e2e8f0 0deg)`,
              }}
            >
              <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-3xl font-bold text-slate-800">
                  {completionRate}%
                </span>

                <span className="text-xs text-slate-500">
                  Complete
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-between text-sm">
            <span className="text-slate-500">Completed</span>
            <span className="font-semibold text-slate-800">
              {completedTasks.length} / {tasks.length}
            </span>
          </div>
        </section>

        {/* Task Status Distribution */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="font-bold text-slate-800">
            Task Status Distribution
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Breakdown of task statuses
          </p>

          <div className="mt-6 space-y-5">
            {statusData.map((item) => {
              const percentage =
                tasks.length === 0
                  ? 0
                  : (item.count / tasks.length) * 100;

              return (
                <div key={item.label}>
                  <div className="mb-2 flex justify-between">
                    <span className="text-sm font-medium text-slate-700">
                      {item.label}
                    </span>

                    <span className="text-sm font-semibold text-slate-800">
                      {item.count}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-4">
            {statusData.map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-2"
              >
                <span className={`h-3 w-3 rounded-full ${item.color}`} />
                <span className="text-xs text-slate-500">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Priority Breakdown */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-bold text-slate-800">
          Priority Breakdown
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Tasks categorized by priority
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {priorityData.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-slate-100 bg-slate-50 p-5"
            >
              <div className="flex items-center gap-2">
                <span className={`h-3 w-3 rounded-full ${item.color}`} />

                <span className="text-sm font-medium text-slate-600">
                  {item.label} Priority
                </span>
              </div>

              <p className={`mt-3 text-3xl font-bold ${item.text}`}>
                {item.count}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {tasks.length === 0
                  ? '0%'
                  : Math.round((item.count / tasks.length) * 100)}{' '}
                of all tasks
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Overdue Tasks */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center gap-3">
          <div className="rounded-lg bg-red-100 p-3 text-red-600">
            <AlertCircle size={22} />
          </div>

          <div>
            <h2 className="font-bold text-slate-800">
              Overdue Tasks
            </h2>

            <p className="text-sm text-slate-500">
              Tasks past their deadlines
            </p>
          </div>
        </div>

        {overdueTasks.length === 0 ? (
          <p className="rounded-lg bg-green-50 p-4 text-sm text-green-700">
            Great! There are no overdue tasks.
          </p>
        ) : (
          <div className="space-y-3">
            {overdueTasks.slice(0, 5).map((task) => {
              const project = projects.find(
                (item) => String(item.id) === String(task.projectId)
              );

              return (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-100 bg-red-50/50 p-4"
                >
                  <div>
                    <p className="font-medium text-slate-800">
                      {task.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {project?.name || 'Project'} · Due{' '}
                      {String(task.dueDate).slice(0, 10)}
                    </p>
                  </div>

                  <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-semibold text-red-700">
                    {task.priority || 'MEDIUM'}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {overdueTasks.length > 5 && (
          <p className="mt-3 text-xs text-slate-500">
            Showing 5 of {overdueTasks.length} overdue tasks.
          </p>
        )}
      </section>

      {/* Projects */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Project Progress
            </h2>

            <p className="text-sm text-slate-500">
              Progress calculated from completed project tasks
            </p>
          </div>

          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-1 text-sm font-semibold text-blue-600"
          >
            View All <ArrowUpRight size={16} />
          </button>
        </div>

        {projects.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No projects available. Create your first project.
          </div>
        ) : (
          <div className="space-y-6">
            {[...projects]
              .sort(
                (a, b) =>
                  getProjectProgress(b.id) - getProjectProgress(a.id)
              )
              .slice(0, 5)
              .map((project) => {
                const progress = getProjectProgress(project.id);
                const taskCount = getProjectTaskCount(project.id);

                return (
                  <div key={project.id}>
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <button
                          onClick={() =>
                            navigate(`/projects/${project.id}`)
                          }
                          className="text-left font-semibold text-slate-800 hover:text-blue-600"
                        >
                          {project.name}
                        </button>

                        <p className="text-xs text-slate-500">
                          {taskCount} tasks · {project.status || 'Active'}
                        </p>
                      </div>

                      <span className="text-sm font-semibold text-slate-700">
                        {progress}%
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-blue-600 transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>

    </div>
  );
}

export default Dashboard;
