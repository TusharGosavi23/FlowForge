package com.teamflow.project.service;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.List;
import java.util.Map;

@Service
public class UserValidationService {

    private final RestTemplate restTemplate = new RestTemplate();

    public boolean userExists(String email, String token) {

        if (email == null || email.isBlank()) {
            return true; // Unassigned tasks are allowed
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);

        HttpEntity<Void> entity = new HttpEntity<>(headers);

        try {
            ResponseEntity<List<Map<String, Object>>> response = restTemplate.exchange(
                    "http://localhost:8080/api/users",
                    HttpMethod.GET,
                    entity,
                    new ParameterizedTypeReference<List<Map<String, Object>>>() {
                    });

            List<Map<String, Object>> users = response.getBody();

            if (users == null) {
                return false;
            }

            return users.stream().anyMatch(user -> email.trim().equalsIgnoreCase(
                    String.valueOf(user.get("email"))));

        } catch (RestClientException exception) {
            throw new RuntimeException(
                    "Unable to verify user with Auth Service. Please try again.",
                    exception);
        }
    }
}