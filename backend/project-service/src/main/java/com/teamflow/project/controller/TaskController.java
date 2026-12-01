
package com.teamflow.project.controller;

import com.teamflow.project.model.Task;
import com.teamflow.project.service.TaskService;
import com.teamflow.project.service.TaskActivityService;
import com.teamflow.project.service.NotificationService;
import com.teamflow.project.service.UserValidationService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api")
public class TaskController {

    private final TaskService taskService;
    private final TaskActivityService taskActivityService;
    private final NotificationService notificationService;
    private final UserValidationService userValidationService;

    public TaskController(
            TaskService taskService,
            TaskActivityService taskActivityService,
            NotificationService notificationService,
            UserValidationService userValidationService) {

        this.taskService = taskService;
        this.taskActivityService = taskActivityService;
        this.notificationService = notificationService;
        this.userValidationService = userValidationService;
    }

    // Validate assignee email against Auth Service
    private void validateAssignee(String email, String authorizationHeader) {

        if (email == null || email.isBlank()) {
            return;
        }

        String token = authorizationHeader;

        if (token != null && token.startsWith("Bearer ")) {
            token = token.substring(7);
        }

        try {
            if (!userValidationService.userExists(email.trim(), token)) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Assignee email is not registered in FlowForge.");
            }
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to verify assignee. Auth Service may be unavailable.");
        }
    }

    // Create task - ADMIN and MANAGER only
    @PostMapping("/projects/{projectId}/tasks")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public ResponseEntity<Task> createTask(
            @PathVariable Long projectId,
            @RequestBody Task task,
            Authentication authentication,
            @RequestHeader("Authorization") String authorizationHeader) {

        String actorEmail = authentication.getName();

        validateAssignee(task.getAssignedToEmail(), authorizationHeader);

        if (task.getAssignedToEmail() != null
                && !task.getAssignedToEmail().isBlank()) {
            task.setAssignedToEmail(task.getAssignedToEmail().trim());
        }

        Task createdTask = taskService.createTask(projectId, task);

        taskActivityService.record(
                createdTask.getId(),
                projectId,
                actorEmail,
                "TASK_CREATED",
                "Created task: " + createdTask.getTitle());

        // Notify assignee
        String assignedEmail = createdTask.getAssignedToEmail();

        if (assignedEmail != null && !assignedEmail.isBlank()
                && !assignedEmail.equalsIgnoreCase(actorEmail)) {

            notificationService.create(
                    assignedEmail,
                    actorEmail + " assigned you a task: " + createdTask.getTitle(),
                    "ASSIGNMENT",
                    createdTask.getId(),
                    projectId);
        }

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(createdTask);
    }

    // Get tasks belonging to a project - all roles
    @GetMapping("/projects/{projectId}/tasks")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'DEVELOPER')")
    public ResponseEntity<List<Task>> getTasksByProject(
            @PathVariable Long projectId) {

        return ResponseEntity.ok(taskService.getTasksByProject(projectId));
    }

    // Get all tasks - all roles
    @GetMapping("/tasks")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'DEVELOPER')")
    public ResponseEntity<List<Task>> getAllTasks() {
        return ResponseEntity.ok(taskService.getAllTasks());
    }

    // Get task by ID - all roles
    @GetMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'DEVELOPER')")
    public ResponseEntity<Task> getTaskById(@PathVariable Long id) {
        return ResponseEntity.ok(taskService.getTaskById(id));
    }

    // Update task - all roles for now
    @PutMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER', 'DEVELOPER')")
    public ResponseEntity<Task> updateTask(
            @PathVariable Long id,
            @RequestBody Task task,
            Authentication authentication,
            @RequestHeader("Authorization") String authorizationHeader) {

        Task oldTask = taskService.getTaskById(id);

        String actorEmail = authentication.getName();

        // Validate only if assignee is actually changed
        String oldAssignee = oldTask.getAssignedToEmail();
        String requestedAssignee = task.getAssignedToEmail();

        String normalizedOld = oldAssignee == null
                ? null
                : oldAssignee.trim().toLowerCase();

        String normalizedRequested = requestedAssignee == null
                || requestedAssignee.isBlank()
                        ? null
                        : requestedAssignee.trim().toLowerCase();

        if (!Objects.equals(normalizedOld, normalizedRequested)) {
            validateAssignee(requestedAssignee, authorizationHeader);
        }

        if (requestedAssignee != null && !requestedAssignee.isBlank()) {
            task.setAssignedToEmail(requestedAssignee.trim());
        }

        Task updatedTask = taskService.updateTask(id, task);

        // Record status change
        if (!Objects.equals(oldTask.getStatus(), updatedTask.getStatus())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "STATUS_CHANGED",
                    "Status changed from " + oldTask.getStatus()
                            + " to " + updatedTask.getStatus());
        }

        // Record title change
        if (!Objects.equals(oldTask.getTitle(), updatedTask.getTitle())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Title changed from \"" + oldTask.getTitle()
                            + "\" to \"" + updatedTask.getTitle() + "\"");
        }

        // Record priority change
        if (!Objects.equals(oldTask.getPriority(), updatedTask.getPriority())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Priority changed from " + oldTask.getPriority()
                            + " to " + updatedTask.getPriority());
        }

        // Record assignment change and notify new assignee
        if (!Objects.equals(oldTask.getAssignedToEmail(),
                updatedTask.getAssignedToEmail())) {

            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Assignee changed from "
                            + (oldTask.getAssignedToEmail() == null
                                    || oldTask.getAssignedToEmail().isBlank()
                                            ? "Unassigned"
                                            : oldTask.getAssignedToEmail())
                            + " to "
                            + (updatedTask.getAssignedToEmail() == null
                                    || updatedTask.getAssignedToEmail().isBlank()
                                            ? "Unassigned"
                                            : updatedTask.getAssignedToEmail()));

            String newAssignee = updatedTask.getAssignedToEmail();

            if (newAssignee != null && !newAssignee.isBlank()
                    && !newAssignee.equalsIgnoreCase(actorEmail)) {

                notificationService.create(
                        newAssignee,
                        actorEmail + " assigned you a task: " + updatedTask.getTitle(),
                        "ASSIGNMENT",
                        updatedTask.getId(),
                        updatedTask.getProjectId());
            }
        }

        // Record due date change
        if (!Objects.equals(oldTask.getDueDate(), updatedTask.getDueDate())) {
            taskActivityService.record(
                    updatedTask.getId(),
                    updatedTask.getProjectId(),
                    actorEmail,
                    "TASK_UPDATED",
                    "Due date changed from " + oldTask.getDueDate()
                            + " to " + updatedTask.getDueDate());
        }

        // Record description change
        if (!Objects.equals(oldTask.getDescription(),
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

    // Delete task - ADMIN and MANAGER only
    @DeleteMapping("/tasks/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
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
