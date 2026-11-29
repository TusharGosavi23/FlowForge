package com.teamflow.project.controller;

import com.teamflow.project.model.TaskComment;
import com.teamflow.project.service.NotificationService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tasks/{taskId}/comments")
public class TaskCommentController {

    private final JdbcTemplate jdbcTemplate;
    private final NotificationService notificationService;

    public TaskCommentController(JdbcTemplate jdbcTemplate,
            NotificationService notificationService) {
        this.jdbcTemplate = jdbcTemplate;
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<TaskComment> getComments(@PathVariable Long taskId) {
        return jdbcTemplate.query(
                "SELECT * FROM task_comments WHERE task_id = ? ORDER BY created_at ASC",
                (rs, rowNum) -> new TaskComment(
                        rs.getLong("id"),
                        rs.getLong("task_id"),
                        rs.getString("author_email"),
                        rs.getString("content"),
                        rs.getTimestamp("created_at").toLocalDateTime()),
                taskId);
    }

    @PostMapping
    @Transactional
    public TaskComment addComment(
            @PathVariable Long taskId,
            @RequestBody CommentRequest request) {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String email = authentication.getName();

        // Fetch task information
        Map<String, Object> task = jdbcTemplate.queryForMap(
                "SELECT project_id, assigned_to_email FROM tasks WHERE id = ?",
                taskId);

        Long projectId = ((Number) task.get("project_id")).longValue();
        String assignedEmail = (String) task.get("assigned_to_email");

        // Insert comment
        jdbcTemplate.update(
                "INSERT INTO task_comments (task_id, author_email, content) VALUES (?, ?, ?)",
                taskId,
                email,
                request.content());

        // Record activity
        jdbcTemplate.update(
                "INSERT INTO task_activities (task_id, project_id, actor_email, action, details) " +
                        "VALUES (?, ?, ?, ?, ?)",
                taskId,
                projectId,
                email,
                "COMMENT_ADDED",
                "Added a comment: " + request.content());

        // Notify assignee if someone else commented
        if (assignedEmail != null && !assignedEmail.isBlank()
                && !assignedEmail.equalsIgnoreCase(email)) {

            notificationService.create(
                    assignedEmail,
                    email + " commented on your task: " + request.content(),
                    "COMMENT",
                    taskId,
                    projectId);
        }

        // Return the latest comment for this task
        return jdbcTemplate.queryForObject(
                "SELECT * FROM task_comments WHERE id = " +
                        "(SELECT MAX(id) FROM task_comments WHERE task_id = ?)",
                (rs, rowNum) -> new TaskComment(
                        rs.getLong("id"),
                        rs.getLong("task_id"),
                        rs.getString("author_email"),
                        rs.getString("content"),
                        rs.getTimestamp("created_at").toLocalDateTime()),
                taskId);
    }

    public record CommentRequest(String content) {
    }
}