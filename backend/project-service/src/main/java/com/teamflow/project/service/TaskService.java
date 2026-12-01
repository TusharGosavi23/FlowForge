
package com.teamflow.project.service;

import com.teamflow.project.model.Project;
import com.teamflow.project.model.Task;
import com.teamflow.project.repository.TaskRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectService projectService;

    public TaskService(
            TaskRepository taskRepository,
            ProjectService projectService) {

        this.taskRepository = taskRepository;
        this.projectService = projectService;
    }

    public Task createTask(Long projectId, Task task) {
        task.setProjectId(projectId);

        if (task.getStatus() == null || task.getStatus().isBlank()) {
            task.setStatus("TODO");
        }

        if (task.getPriority() == null || task.getPriority().isBlank()) {
            task.setPriority("MEDIUM");
        }

        Task createdTask = taskRepository.save(task);

        updateProjectStatus(projectId);

        return createdTask;
    }

    public List<Task> getTasksByProject(Long projectId) {
        return taskRepository.findByProjectId(projectId);
    }

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public Task getTaskById(Long id) {
        return taskRepository.findById(id);
    }

    public Task updateTask(Long id, Task task) {

        Task existingTask = taskRepository.findById(id);

        Long projectId = existingTask.getProjectId();

        task.setProjectId(projectId);

        if (task.getStatus() == null || task.getStatus().isBlank()) {
            task.setStatus(existingTask.getStatus());
        }

        if (task.getPriority() == null || task.getPriority().isBlank()) {
            task.setPriority(existingTask.getPriority());
        }

        Task updatedTask = taskRepository.update(id, task);

        updateProjectStatus(projectId);

        return updatedTask;
    }

    public void deleteTask(Long id) {

        Task existingTask = taskRepository.findById(id);

        Long projectId = existingTask.getProjectId();

        taskRepository.deleteById(id);

        updateProjectStatus(projectId);
    }

    private void updateProjectStatus(Long projectId) {

        List<Task> tasks = taskRepository.findByProjectId(projectId);

        // Keep the existing project status if it has no tasks
        if (tasks == null || tasks.isEmpty()) {
            return;
        }

        long completedTasks = tasks.stream()
                .filter(task -> "COMPLETED".equalsIgnoreCase(task.getStatus()))
                .count();

        long todoTasks = tasks.stream()
                .filter(task -> "TODO".equalsIgnoreCase(task.getStatus()))
                .count();

        String newStatus;

        if (completedTasks == tasks.size()) {
            newStatus = "COMPLETED";
        } else if (todoTasks == tasks.size()) {
            newStatus = "PLANNED";
        } else {
            newStatus = "IN_PROGRESS";
        }

        Project project = projectService.getProjectById(projectId);

        if (project != null
                && !newStatus.equalsIgnoreCase(project.getStatus())) {

            project.setStatus(newStatus);

            projectService.updateProject(projectId, project);
        }
    }
}
