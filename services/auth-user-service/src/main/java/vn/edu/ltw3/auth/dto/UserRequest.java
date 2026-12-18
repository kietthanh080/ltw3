package vn.edu.ltw3.auth.dto;

public record UserRequest(
        String username,
        String email,
        String password,
        String fullName,
        String avatarUrl,
        Integer roleId,
        Boolean isActive
) {}
