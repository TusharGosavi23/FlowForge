package com.teamflow.project.controller;

import com.teamflow.project.model.Task;
import com.teamflow.project.service.TaskService;
import com.teamflow.project.service.TaskActivityService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class TaskController {

    private final TaskService taskService;
    private final TaskActivityService taskActivityService;

    public TaskController(TaskService taskService,
            TaskActivityService taskActivityService) {
        this.taskService = taskService;
        this.taskActivityService = taskActivityService;
    }

    // Create task under a project
    @PostMapping("/projects/{projectId}/tasks")
    public ResponseEntity<Task> createTask(
            @PathVariable Long projectId,
            @RequestBody Task task,
            Authentication authentication) {

        Task createdTask = taskService.createTask(projectId, task);

        taskActivityService.record(
                createdTask.getId(),
                projectId,
                authentication.getName(),
                "TASK_CREATED",
                "Created task: " + createdTask.getTitle());

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(createdTask);
    }

    // Get all tasks belonging to a project
    @GetMapping("/projects/{projectId}/tasks")
    public ResponseEntity<List<Task>> getTasksByProject(
            @PathVariable Long projectId) {

        return ResponseEntity.ok(
                taskService.getTasksByProject(projectId));
    }

    // Get all tasks across projects
    @GetMapping("/tasks")
    public ResponseEntity<List<Task>> getAllTasks() {
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    // Get task by ID
    @GetMapping("/tasks/{id}")
    public ResponseEntity<Task> getTaskById(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                taskService.getTaskById(id));
    }

    // Update task and automatically record changes
    @PutMapping("/tasks/{id}")
    public ResponseEntity<Task> updateTask(
            @PathVariable Long id,
            @RequestBody Task task,
            Authentication authentication) {

        Task oldTask = taskService.getTaskById(id);

        Task updatedTask = taskService.updateTask(id, task);

        String actorEmail = authentication.getName();

        // Record status change
        if (!java.util.Objects.equals(oldTask.getStatus(), updatedTask.getStatus())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "STATUS_CHANGED",
                    "Status changed from " + oldTask.getStatus()
                            + " to " + updatedTask.getStatus());
        }

        // Record title change
        if (!java.util.Objects.equals(oldTask.getTitle(), updatedTask.getTitle())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Title changed from \"" + oldTask.getTitle()
                            + "\" to \"" + updatedTask.getTitle() + "\"");
        }

        // Record priority change
        if (!java.util.Objects.equals(oldTask.getPriority(), updatedTask.getPriority())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Priority changed from " + oldTask.getPriority()
                            + " to " + updatedTask.getPriority());
        }

        // Record assignment change
        if (!java.util.Objects.equals(oldTask.getAssignedToEmail(),
                updatedTask.getAssignedToEmail())) {

            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Assignee changed from "
                            + (oldTask.getAssignedToEmail() == null
                                    ? "Unassigned"
                                    : oldTask.getAssignedToEmail())
                            + " to "
                            + (updatedTask.getAssignedToEmail() == null
                                    ? "Unassigned"
                                    : updatedTask.getAssignedToEmail()));
        }

        // Record due date change
        if (!java.util.Objects.equals(oldTask.getDueDate(), updatedTask.getDueDate())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Due date changed from " + oldTask.getDueDate()
                            + " to " + updatedTask.getDueDate());
        }

        // Record description change
        if (!java.util.Objects.equals(oldTask.getDescription(),
                updatedTask.getDescription())) {

            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Task description updated");
        }

        return ResponseEntity.ok(updatedTask);
    }

    // Delete task and record activity before deletion
    @DeleteMapping("/tasks/{id}")
    public ResponseEntity<Void> deleteTask(
            @PathVariable Long id,
            Authentication authentication) {

        Task task = taskService.getTaskById(id);

        taskActivityService.record(
                task.getId(),
                task.getProjectId(),
                authentication.getName(),
                "TASK_DELETED",
                "Deleted task: " + task.getTitle());

        taskService.deleteTask(id);

        return ResponseEntity.noContent().build();
    }
}