package com.teamflow.project.controller;

import com.teamflow.project.model.TaskActivity;
import com.teamflow.project.service.TaskActivityService;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
public class TaskActivityController {

    private final TaskActivityService taskActivityService;

    public TaskActivityController(TaskActivityService taskActivityService) {
        this.taskActivityService = taskActivityService;
    }

    @GetMapping("/api/tasks/{taskId}/activities")
    public List<TaskActivity> getTaskActivities(@PathVariable Long taskId) {
        return taskActivityService.getByTask(taskId);
    }

    @GetMapping("/api/projects/{projectId}/activities")
    public List<TaskActivity> getProjectActivities(@PathVariable Long projectId) {
        return taskActivityService.getByProject(projectId);
    }
}