package com.teamflow.project.service;

import com.teamflow.project.model.Notification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class NotificationService {

    private final JdbcTemplate jdbcTemplate;

    public NotificationService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    // Fetch notifications for a user
    public List<Notification> getByUser(String email) {
        return jdbcTemplate.query(
                "SELECT * FROM notifications WHERE recipient_email = ? ORDER BY created_at DESC",
                (rs, rowNum) -> new Notification(
                        rs.getLong("id"),
                        rs.getString("recipient_email"),
                        rs.getString("message"),
                        rs.getString("type"),
                        rs.getObject("task_id", Long.class),
                        rs.getObject("project_id", Long.class),
                        rs.getBoolean("is_read"),
                        rs.getTimestamp("created_at").toLocalDateTime()),
                email);
    }

    // Count unread notifications
    public int getUnreadCount(String email) {
        return jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM notifications WHERE recipient_email = ? AND is_read = FALSE",
                Integer.class,
                email);
    }

    // Create notification
    public void create(String email, String message, String type,
            Long taskId, Long projectId) {
        jdbcTemplate.update(
                "INSERT INTO notifications (recipient_email, message, type, task_id, project_id) " +
                        "VALUES (?, ?, ?, ?, ?)",
                email,
                message,
                type,
                taskId,
                projectId);
    }

    // Mark one notification as read (only its recipient)
    public void markAsRead(Long notificationId, String email) {
        jdbcTemplate.update(
                "UPDATE notifications SET is_read = TRUE " +
                        "WHERE id = ? AND recipient_email = ?",
                notificationId,
                email);
    }

    // Mark all notifications as read for a user
    public void markAllAsRead(String email) {
        jdbcTemplate.update(
                "UPDATE notifications SET is_read = TRUE " +
                        "WHERE recipient_email = ? AND is_read = FALSE",
                email);
    }
}