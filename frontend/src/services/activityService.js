import { apiRequest } from "./api";

export const activityService = {
  getByProject: (projectId) =>
    apiRequest(`/api/projects/${projectId}/activities`),

  getByTask: (taskId) =>
    apiRequest(`/api/tasks/${taskId}/activities`),
};