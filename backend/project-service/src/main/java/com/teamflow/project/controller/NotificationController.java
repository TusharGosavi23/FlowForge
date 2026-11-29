package com.teamflow.project.controller;

import com.teamflow.project.model.Notification;
import com.teamflow.project.service.NotificationService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    // Get all notifications for authenticated user
    @GetMapping
    public List<Notification> getNotifications(Authentication authentication) {
        return notificationService.getByUser(authentication.getName());
    }

    // Get unread count
    @GetMapping("/unread-count")
    public int getUnreadCount(Authentication authentication) {
        return notificationService.getUnreadCount(authentication.getName());
    }

    // Mark one notification as read
    @PutMapping("/{id}/read")
    public void markAsRead(
            @PathVariable Long id,
            Authentication authentication) {
        notificationService.markAsRead(id, authentication.getName());
    }

    // Mark all notifications as read
    @PutMapping("/read-all")
    public void markAllAsRead(Authentication authentication) {
        notificationService.markAllAsRead(authentication.getName());
    }
}