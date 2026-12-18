package vn.edu.ltw3.auth.dto;

public record LoginRequest(
        String usernameOrEmail,
        String password
) {}
