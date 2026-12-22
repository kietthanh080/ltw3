package vn.edu.ltw3.learning.dto;

import vn.edu.ltw3.learning.entity.MemberStatus;

// Dữ liệu yêu cầu giảng viên/admin duyệt hoặc chặn thành viên lớp học
public record UpdateMemberStatusRequest(
        MemberStatus status
) {}
