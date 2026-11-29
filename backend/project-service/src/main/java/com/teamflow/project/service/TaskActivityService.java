package com.teamflow.project.service;

import com.teamflow.project.model.TaskActivity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class TaskActivityService {

    private final JdbcTemplate jdbcTemplate;

    public TaskActivityService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    private final RowMapper<TaskActivity> rowMapper = (rs, rowNum) -> {
        TaskActivity activity = new TaskActivity();
        activity.setId(rs.getLong("id"));
        activity.setTaskId(rs.getLong("task_id"));
        activity.setProjectId(rs.getLong("project_id"));
        activity.setActorEmail(rs.getString("actor_email"));
        activity.setAction(rs.getString("action"));
        activity.setDetails(rs.getString("details"));
        activity.setCreatedAt(rs.getTimestamp("created_at").toLocalDateTime());
        return activity;
    };

    public void record(Long taskId, Long projectId, String actorEmail,
            String action, String details) {

        jdbcTemplate.update(
                """
                        INSERT INTO task_activities
                        (task_id, project_id, actor_email, action, details)
                        VALUES (?, ?, ?, ?, ?)
                        """,
                taskId, projectId, actorEmail, action, details);
    }

    public List<TaskActivity> getByTask(Long taskId) {
        return jdbcTemplate.query(
                "SELECT * FROM task_activities WHERE task_id = ? ORDER BY created_at DESC, id DESC",
                rowMapper,
                taskId);
    }

    public List<TaskActivity> getByProject(Long projectId) {
        return jdbcTemplate.query(
                "SELECT * FROM task_activities WHERE project_id = ? ORDER BY created_at DESC, id DESC",
                rowMapper,
                projectId);
    }
}