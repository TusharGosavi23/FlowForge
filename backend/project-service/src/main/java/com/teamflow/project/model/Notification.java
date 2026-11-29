package com.teamflow.project.model;

import java.time.LocalDateTime;

public class Notification {

    private Long id;
    private String recipientEmail;
    private String message;
    private String type;
    private Long taskId;
    private Long projectId;
    private Boolean isRead;
    private LocalDateTime createdAt;

    public Notification() {
    }

    public Notification(Long id, String recipientEmail, String message,
            String type, Long taskId, Long projectId,
            Boolean isRead, LocalDateTime createdAt) {
        this.id = id;
        this.recipientEmail = recipientEmail;
        this.message = message;
        this.type = type;
        this.taskId = taskId;
        this.projectId = projectId;
        this.isRead = isRead;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getRecipientEmail() {
        return recipientEmail;
    }

    public void setRecipientEmail(String recipientEmail) {
        this.recipientEmail = recipientEmail;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getTaskId() {
        return taskId;
    }

    public void setTaskId(Long taskId) {
        this.taskId = taskId;
    }

    public Long getProjectId() {
        return projectId;
    }

    public void setProjectId(Long projectId) {
        this.projectId = projectId;
    }

    public Boolean getIsRead() {
        return isRead;
    }

    public void setIsRead(Boolean isRead) {
        this.isRead = isRead;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}