// Tầng gọi API chuẩn hóa kết nối 3 Spring Boot service (8081 / 8082 / 8083)
// Kèm bộ mô phỏng dữ liệu đầy đủ khi người dùng bật chế độ Xem trước (Preview).

import { createSeedDatabase } from "./seedData.js";
import { store, saveSession, isPreviewMode } from "./store.js";

let previewDb = createSeedDatabase();

export function resetPreviewDb() {
  previewDb = createSeedDatabase();
}

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

function nextNumericId(list) {
  return list.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function makeUuid() {
  if (crypto?.randomUUID) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getBaseUrl(service) {
  if (service === "auth") return store.config.authUrl;
  if (service === "learning") return store.config.learningUrl;
  if (service === "exam") return store.config.examUrl;
  throw new ApiError("Dịch vụ không hợp lệ: " + service);
}

async function tryRefreshAccessToken() {
  const refreshToken = store.session?.refreshToken;
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${store.config.authUrl}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    saveSession({
      ...store.session,
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || refreshToken,
      user: data.user || store.session.user,
    });
    return true;
  } catch {
    return false;
  }
}

async function liveRequest(service, path, options = {}, retried = false) {
  const url = `${getBaseUrl(service)}${path}`;
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (!options.public && store.session?.accessToken) {
    headers["Authorization"] = `Bearer ${store.session.accessToken}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method: options.method || "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      `Không kết nối được tới ${service}-service (${getBaseUrl(service)}). Kiểm tra Spring Boot đã khởi chạy chưa.`,
      0
    );
  }

  if (response.status === 401 && !options.public && !retried) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      return liveRequest(service, path, options, true);
    }
  }

  if (response.status === 204) return null;

  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { message: text };
    }
  }

  if (!response.ok) {
    const msg =
      payload?.message ||
      payload?.error ||
      `Yêu cầu thất bại (HTTP ${response.status}).`;
    throw new ApiError(msg, response.status);
  }

  return payload;
}

// ============================================================================
// BỘ XỬ LÝ CHẾ ĐỘ XEM TRƯỚC (PREVIEW MODE) — HỖ TRỢ CRUD ĐẦY ĐỦ TRÊN BỘ NHỚ
// ============================================================================
function previewRequest(service, path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body;
  const [cleanPath, queryString] = path.split("?");
  const params = new URLSearchParams(queryString || "");
  const clone = (v) => JSON.parse(JSON.stringify(v));

  const requireAdminPreview = () => {
    if (store.session?.user?.roleName !== "ADMIN") {
      throw new ApiError("Chỉ ADMIN mới có quyền thực hiện thao tác này.", 403);
    }
  };

  // --- AUTH SERVICE ---
  if (service === "auth") {
    if (cleanPath === "/api/roles") {
      if (method === "GET") return clone(previewDb.roles);
      if (method === "POST") {
        requireAdminPreview();
        const name = (body?.name || "").trim().toUpperCase();
        if (!name) throw new ApiError("Tên vai trò không được để trống.", 400);
        if (previewDb.roles.some((r) => r.name === name)) {
          throw new ApiError("Vai trò đã tồn tại: " + name, 409);
        }
        const created = { id: nextNumericId(previewDb.roles), name };
        previewDb.roles.push(created);
        return clone(created);
      }
    }
    const roleMatch = cleanPath.match(/^\/api\/roles\/(\d+)$/);
    if (roleMatch) {
      const id = Number(roleMatch[1]);
      const idx = previewDb.roles.findIndex((r) => r.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy vai trò.", 404);
      if (method === "PUT") {
        requireAdminPreview();
        previewDb.roles[idx].name = (body?.name || "").trim().toUpperCase();
        return clone(previewDb.roles[idx]);
      }
      if (method === "DELETE") {
        requireAdminPreview();
        previewDb.roles.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/users") {
      if (method === "GET") {
        let list = previewDb.users;
        if (params.get("roleId")) list = list.filter((u) => u.roleId === Number(params.get("roleId")));
        if (params.get("active")) list = list.filter((u) => String(u.isActive) === params.get("active"));
        return clone(list);
      }
      if (method === "POST") {
        requireAdminPreview();
        if (!body?.username || !body?.email || !body?.password || !body?.fullName) {
          throw new ApiError("Vui lòng nhập đầy đủ username, email, mật khẩu và họ tên.", 400);
        }
        if (body.password.length < 6) {
          throw new ApiError("Mật khẩu phải có ít nhất 6 ký tự.", 400);
        }
        if (previewDb.users.some((u) => u.username === body.username.trim())) {
          throw new ApiError("Username đã tồn tại.", 409);
        }
        const role = previewDb.roles.find((r) => r.id === Number(body.roleId || 3)) || previewDb.roles[2];
        const created = {
          id: nextNumericId(previewDb.users),
          username: body.username.trim(),
          email: body.email.trim(),
          fullName: body.fullName.trim(),
          avatarUrl: body.avatarUrl || "",
          roleId: role.id,
          roleName: role.name,
          isActive: body.isActive ?? true,
          createdAt: new Date().toISOString().slice(0, 19),
          updatedAt: new Date().toISOString().slice(0, 19),
        };
        previewDb.users.push(created);
        return clone(created);
      }
    }
    const userMatch = cleanPath.match(/^\/api\/users\/(\d+)$/);
    if (userMatch) {
      const id = Number(userMatch[1]);
      const idx = previewDb.users.findIndex((u) => u.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy người dùng.", 404);
      if (method === "PUT") {
        requireAdminPreview();
        const role = body?.roleId
          ? previewDb.roles.find((r) => r.id === Number(body.roleId))
          : null;
        previewDb.users[idx] = {
          ...previewDb.users[idx],
          ...(body.fullName ? { fullName: body.fullName.trim() } : {}),
          ...(body.email ? { email: body.email.trim() } : {}),
          ...(body.isActive !== undefined ? { isActive: Boolean(body.isActive) } : {}),
          ...(role ? { roleId: role.id, roleName: role.name } : {}),
          updatedAt: new Date().toISOString().slice(0, 19),
        };
        return clone(previewDb.users[idx]);
      }
      if (method === "DELETE") {
        requireAdminPreview();
        previewDb.users.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/refresh-tokens" && method === "GET") {
      return clone(previewDb.refreshTokens);
    }
    const rtRevoke = cleanPath.match(/^\/api\/refresh-tokens\/(\d+)\/revoke$/);
    if (rtRevoke && method === "PATCH") {
      const item = previewDb.refreshTokens.find((t) => t.id === Number(rtRevoke[1]));
      if (!item) throw new ApiError("Không tìm thấy token.", 404);
      item.revoked = true;
      return clone(item);
    }
    const rtDel = cleanPath.match(/^\/api\/refresh-tokens\/(\d+)$/);
    if (rtDel && method === "DELETE") {
      requireAdminPreview();
      previewDb.refreshTokens = previewDb.refreshTokens.filter((t) => t.id !== Number(rtDel[1]));
      return null;
    }
  }

  // --- CLASSROOM LEARNING SERVICE ---
  if (service === "learning") {
    if (cleanPath === "/api/subjects") {
      if (method === "GET") return clone(previewDb.subjects);
      if (method === "POST") {
        const code = (body?.code || "").trim().toUpperCase();
        if (!/^[A-Z0-9_-]{2,50}$/.test(code)) {
          throw new ApiError("Mã môn học dài 2-50 ký tự, không chứa khoảng trắng.", 400);
        }
        if (previewDb.subjects.some((s) => s.code === code)) {
          throw new ApiError("Mã môn học đã tồn tại: " + code, 409);
        }
        const created = {
          id: nextNumericId(previewDb.subjects),
          code,
          name: (body?.name || "").trim(),
          description: body?.description || "",
          thumbnailUrl: body?.thumbnailUrl || "",
          createdAt: new Date().toISOString().slice(0, 19),
        };
        previewDb.subjects.push(created);
        return clone(created);
      }
    }
    const subMatch = cleanPath.match(/^\/api\/subjects\/(\d+)$/);
    if (subMatch) {
      const id = Number(subMatch[1]);
      const idx = previewDb.subjects.findIndex((s) => s.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy môn học.", 404);
      if (method === "PUT") {
        previewDb.subjects[idx] = {
          ...previewDb.subjects[idx],
          ...body,
          code: (body.code || previewDb.subjects[idx].code).trim().toUpperCase(),
        };
        return clone(previewDb.subjects[idx]);
      }
      if (method === "DELETE") {
        previewDb.subjects.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/classrooms") {
      if (method === "GET") return clone(previewDb.classrooms);
      if (method === "POST") {
        const joinCode = (body?.joinCode || "").trim().toUpperCase();
        if (!/^[A-Z0-9]{4,10}$/.test(joinCode)) {
          throw new ApiError("Mã tham gia lớp (joinCode) phải dài 4-10 ký tự chữ hoặc số.", 400);
        }
        if (previewDb.classrooms.some((c) => c.joinCode === joinCode)) {
          throw new ApiError("Mã tham gia lớp đã tồn tại: " + joinCode, 409);
        }
        const created = {
          id: nextNumericId(previewDb.classrooms),
          subjectId: Number(body.subjectId),
          teacherId: Number(body.teacherId || store.session.user.id),
          name: (body.name || "").trim(),
          joinCode,
          description: body.description || "",
          isActive: body.isActive ?? true,
          createdAt: new Date().toISOString().slice(0, 19),
        };
        previewDb.classrooms.push(created);
        return clone(created);
      }
    }
    const clsOverview = cleanPath.match(/^\/api\/classrooms\/(\d+)\/overview$/);
    if (clsOverview && method === "GET") {
      const id = Number(clsOverview[1]);
      const classroom = previewDb.classrooms.find((c) => c.id === id);
      if (!classroom) throw new ApiError("Không tìm thấy lớp học.", 404);
      const subject = previewDb.subjects.find((s) => s.id === classroom.subjectId);
      const sections = previewDb.sections
        .filter((s) => s.classroomId === id)
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .map((section) => ({
          section,
          lessons: previewDb.lessons
            .filter((l) => l.sectionId === section.id)
            .sort((a, b) => a.orderIndex - b.orderIndex),
        }));
      return clone({
        classroom,
        subject,
        approvedMemberCount: previewDb.classroomMembers.filter(
          (m) => m.classroomId === id && m.status === "APPROVED"
        ).length,
        sections,
        schedules: previewDb.classSchedules.filter((s) => s.classroomId === id),
        assignments: previewDb.classroomAssignments.filter((a) => a.classroomId === id),
      });
    }
    const clsMatch = cleanPath.match(/^\/api\/classrooms\/(\d+)$/);
    if (clsMatch) {
      const id = Number(clsMatch[1]);
      const idx = previewDb.classrooms.findIndex((c) => c.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy lớp học.", 404);
      if (method === "PUT") {
        previewDb.classrooms[idx] = { ...previewDb.classrooms[idx], ...body };
        return clone(previewDb.classrooms[idx]);
      }
      if (method === "DELETE") {
        previewDb.classrooms.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/classroom-members") {
      if (method === "GET") return clone(previewDb.classroomMembers);
      if (method === "POST") {
        const created = {
          id: nextNumericId(previewDb.classroomMembers),
          classroomId: Number(body.classroomId),
          studentId: Number(body.studentId),
          status: body.status || "APPROVED",
          progressPercent: Number(body.progressPercent || 0),
          joinedAt: new Date().toISOString().slice(0, 19),
        };
        previewDb.classroomMembers.push(created);
        return clone(created);
      }
    }
    const memStatus = cleanPath.match(/^\/api\/classroom-members\/(\d+)\/status$/);
    if (memStatus && method === "PATCH") {
      const item = previewDb.classroomMembers.find((m) => m.id === Number(memStatus[1]));
      if (!item) throw new ApiError("Không tìm thấy thành viên lớp.", 404);
      item.status = body.status;
      return clone(item);
    }
    const memMatch = cleanPath.match(/^\/api\/classroom-members\/(\d+)$/);
    if (memMatch) {
      const id = Number(memMatch[1]);
      const idx = previewDb.classroomMembers.findIndex((m) => m.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy thành viên lớp.", 404);
      if (method === "PUT") {
        previewDb.classroomMembers[idx] = { ...previewDb.classroomMembers[idx], ...body };
        return clone(previewDb.classroomMembers[idx]);
      }
      if (method === "DELETE") {
        previewDb.classroomMembers.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/sections") {
      if (method === "GET") return clone(previewDb.sections);
      if (method === "POST") {
        const created = {
          id: nextNumericId(previewDb.sections),
          classroomId: Number(body.classroomId),
          title: (body.title || "").trim(),
          orderIndex: Number(body.orderIndex || 1),
        };
        previewDb.sections.push(created);
        return clone(created);
      }
    }
    const secMatch = cleanPath.match(/^\/api\/sections\/(\d+)$/);
    if (secMatch) {
      const id = Number(secMatch[1]);
      const idx = previewDb.sections.findIndex((s) => s.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy chương học.", 404);
      if (method === "PUT") {
        previewDb.sections[idx] = { ...previewDb.sections[idx], ...body };
        return clone(previewDb.sections[idx]);
      }
      if (method === "DELETE") {
        previewDb.sections.splice(idx, 1);
        previewDb.lessons = previewDb.lessons.filter((l) => l.sectionId !== id);
        return null;
      }
    }

    if (cleanPath === "/api/lessons") {
      if (method === "GET") return clone(previewDb.lessons);
      if (method === "POST") {
        const created = {
          id: nextNumericId(previewDb.lessons),
          sectionId: Number(body.sectionId),
          title: (body.title || "").trim(),
          contentHtml: body.contentHtml || "",
          videoUrl: body.videoUrl || "",
          attachmentPdfUrl: body.attachmentPdfUrl || "",
          orderIndex: Number(body.orderIndex || 1),
        };
        previewDb.lessons.push(created);
        return clone(created);
      }
    }
    const lesMatch = cleanPath.match(/^\/api\/lessons\/(\d+)$/);
    if (lesMatch) {
      const id = Number(lesMatch[1]);
      const idx = previewDb.lessons.findIndex((l) => l.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy bài học.", 404);
      if (method === "PUT") {
        previewDb.lessons[idx] = { ...previewDb.lessons[idx], ...body };
        return clone(previewDb.lessons[idx]);
      }
      if (method === "DELETE") {
        previewDb.lessons.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/class-schedules") {
      if (method === "GET") return clone(previewDb.classSchedules);
      if (method === "POST") {
        if (body.startTime >= body.endTime) {
          throw new ApiError("Giờ bắt đầu (startTime) phải sớm hơn giờ kết thúc (endTime).", 400);
        }
        const created = {
          id: nextNumericId(previewDb.classSchedules),
          classroomId: Number(body.classroomId),
          sectionId: body.sectionId ? Number(body.sectionId) : null,
          title: (body.title || "").trim(),
          scheduleDate: body.scheduleDate,
          startTime: body.startTime,
          endTime: body.endTime,
          meetingUrl: body.meetingUrl || "",
          status: body.status || "UPCOMING",
          note: body.note || "",
        };
        previewDb.classSchedules.push(created);
        return clone(created);
      }
    }
    const csMatch = cleanPath.match(/^\/api\/class-schedules\/(\d+)$/);
    if (csMatch) {
      const id = Number(csMatch[1]);
      const idx = previewDb.classSchedules.findIndex((s) => s.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy lịch học.", 404);
      if (method === "PUT") {
        if (body.startTime && body.endTime && body.startTime >= body.endTime) {
          throw new ApiError("Giờ bắt đầu phải sớm hơn giờ kết thúc.", 400);
        }
        previewDb.classSchedules[idx] = { ...previewDb.classSchedules[idx], ...body };
        return clone(previewDb.classSchedules[idx]);
      }
      if (method === "DELETE") {
        previewDb.classSchedules.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/classroom-assignments") {
      if (method === "GET") return clone(previewDb.classroomAssignments);
      if (method === "POST") {
        if (Number(body.maxAttempts) < 1) {
          throw new ApiError("Số lượt làm tối đa (maxAttempts) phải >= 1.", 400);
        }
        const created = {
          id: nextNumericId(previewDb.classroomAssignments),
          classroomId: Number(body.classroomId),
          sectionId: body.sectionId ? Number(body.sectionId) : null,
          mockExamId: body.mockExamId,
          title: (body.title || "").trim(),
          startTime: body.startTime || null,
          deadline: body.deadline || null,
          maxAttempts: Number(body.maxAttempts || 3),
        };
        previewDb.classroomAssignments.push(created);
        return clone(created);
      }
    }
    const caMatch = cleanPath.match(/^\/api\/classroom-assignments\/(\d+)$/);
    if (caMatch) {
      const id = Number(caMatch[1]);
      const idx = previewDb.classroomAssignments.findIndex((a) => a.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy bài tập.", 404);
      if (method === "PUT") {
        previewDb.classroomAssignments[idx] = { ...previewDb.classroomAssignments[idx], ...body };
        return clone(previewDb.classroomAssignments[idx]);
      }
      if (method === "DELETE") {
        previewDb.classroomAssignments.splice(idx, 1);
        return null;
      }
    }
  }

  // --- EXAM SERVICE ---
  if (service === "exam") {
    if (cleanPath === "/api/questions") {
      if (method === "GET") return clone(previewDb.questions);
      if (method === "POST") {
        const created = {
          id: makeUuid(),
          subjectId: Number(body.subjectId),
          sectionTag: body.sectionTag || "",
          type: body.type,
          difficulty: body.difficulty || "MEDIUM",
          contentHtml: body.contentHtml,
          optionsJson: body.optionsJson || "[]",
          explanationHtml: body.explanationHtml || "",
          sourceFile: body.sourceFile || "",
          createdBy: store.session.user.id,
        };
        previewDb.questions.unshift(created);
        return clone(created);
      }
    }
    const qMatch = cleanPath.match(/^\/api\/questions\/([^/]+)$/);
    if (qMatch) {
      const id = qMatch[1];
      const idx = previewDb.questions.findIndex((q) => q.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy câu hỏi.", 404);
      if (method === "PUT") {
        previewDb.questions[idx] = { ...previewDb.questions[idx], ...body };
        return clone(previewDb.questions[idx]);
      }
      if (method === "DELETE") {
        previewDb.questions.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/mock-exams") {
      if (method === "GET") return clone(previewDb.mockExams);
      if (method === "POST") {
        if (Number(body.passScore) < 0 || Number(body.passScore) > 10) {
          throw new ApiError("Điểm đạt (passScore) phải nằm trong khoảng 0 đến 10.", 400);
        }
        const created = {
          id: makeUuid(),
          title: (body.title || "").trim(),
          subjectId: Number(body.subjectId),
          examType: body.examType || "PRACTICE",
          durationMinutes: Number(body.durationMinutes),
          totalQuestions: Number(body.totalQuestions),
          passScore: Number(body.passScore ?? 5),
          isPublic: Boolean(body.isPublic),
          questionIds: body.questionIds || "[]",
          createdBy: store.session.user.id,
        };
        previewDb.mockExams.unshift(created);
        return clone(created);
      }
    }
    const meMatch = cleanPath.match(/^\/api\/mock-exams\/([^/]+)$/);
    if (meMatch) {
      const id = meMatch[1];
      const idx = previewDb.mockExams.findIndex((m) => m.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy đề mẫu.", 404);
      if (method === "PUT") {
        previewDb.mockExams[idx] = { ...previewDb.mockExams[idx], ...body };
        return clone(previewDb.mockExams[idx]);
      }
      if (method === "DELETE") {
        previewDb.mockExams.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/exam-schedules") {
      if (method === "GET") return clone(previewDb.examSchedules);
      if (method === "POST") {
        if (body.startAt >= body.endAt) {
          throw new ApiError("Thời gian mở thi (startAt) phải sớm hơn thời gian đóng (endAt).", 400);
        }
        const created = {
          id: nextNumericId(previewDb.examSchedules),
          mockExamId: body.mockExamId,
          classroomId: body.classroomId ? Number(body.classroomId) : null,
          subjectId: Number(body.subjectId),
          title: (body.title || "").trim(),
          startAt: body.startAt,
          endAt: body.endAt,
          lateEntryMinutes: Number(body.lateEntryMinutes ?? 15),
          maxAttempts: Number(body.maxAttempts ?? 1),
          status: body.status || "SCHEDULED",
        };
        previewDb.examSchedules.unshift(created);
        return clone(created);
      }
    }
    const esMatch = cleanPath.match(/^\/api\/exam-schedules\/(\d+)$/);
    if (esMatch) {
      const id = Number(esMatch[1]);
      const idx = previewDb.examSchedules.findIndex((s) => s.id === id);
      if (idx === -1) throw new ApiError("Không tìm thấy lịch thi.", 404);
      if (method === "PUT") {
        previewDb.examSchedules[idx] = { ...previewDb.examSchedules[idx], ...body };
        return clone(previewDb.examSchedules[idx]);
      }
      if (method === "DELETE") {
        previewDb.examSchedules.splice(idx, 1);
        return null;
      }
    }

    if (cleanPath === "/api/exam-attempts" && method === "GET") {
      return clone(previewDb.examAttempts);
    }
    const attResult = cleanPath.match(/^\/api\/exam-attempts\/(\d+)\/result$/);
    if (attResult && method === "GET") {
      const id = Number(attResult[1]);
      const attempt = previewDb.examAttempts.find((a) => a.id === id);
      if (!attempt) throw new ApiError("Không tìm thấy lượt thi.", 404);
      const mockExam = previewDb.mockExams.find((m) => m.id === attempt.mockExamId);
      const answers = previewDb.attemptAnswers
        .filter((a) => a.attemptId === id)
        .map((ans) => {
          const q = previewDb.questions.find((qq) => qq.id === ans.questionId);
          return {
            questionId: ans.questionId,
            sectionTag: ans.sectionTag,
            contentHtml: q?.contentHtml || "(Câu hỏi đã bị xóa)",
            selectedOption: ans.selectedOption,
            isCorrect: ans.isCorrect,
            isFlagged: ans.isFlagged,
            explanationHtml: q?.explanationHtml || "",
          };
        });
      return clone({
        attempt,
        mockExamTitle: mockExam?.title || "Đề thi",
        passScore: mockExam?.passScore ?? 5,
        passed: Number(attempt.score) >= Number(mockExam?.passScore ?? 5),
        answers,
      });
    }
    const attDel = cleanPath.match(/^\/api\/exam-attempts\/(\d+)$/);
    if (attDel && method === "DELETE") {
      const id = Number(attDel[1]);
      previewDb.examAttempts = previewDb.examAttempts.filter((a) => a.id !== id);
      return null;
    }

    if (cleanPath === "/api/leaderboard" && method === "GET") {
      return clone(previewDb.leaderboard);
    }
    const lbDel = cleanPath.match(/^\/api\/leaderboard\/(\d+)$/);
    if (lbDel && method === "DELETE") {
      previewDb.leaderboard = previewDb.leaderboard.filter((l) => l.id !== Number(lbDel[1]));
      return null;
    }

    if (cleanPath === "/api/topic-stats" && method === "GET") {
      return clone(previewDb.topicStats);
    }

    if (cleanPath === "/api/notifications") {
      if (method === "GET") {
        if (store.session.user.roleName === "ADMIN") return clone(previewDb.notifications);
        return clone(previewDb.notifications.filter((n) => n.userId === store.session.user.id));
      }
      if (method === "POST") {
        const created = {
          id: nextNumericId(previewDb.notifications),
          userId: Number(body.userId),
          title: (body.title || "").trim(),
          message: (body.message || "").trim(),
          type: body.type || "SYSTEM",
          referenceId: body.referenceId || null,
          isRead: false,
          createdAt: new Date().toISOString().slice(0, 19),
        };
        previewDb.notifications.unshift(created);
        return clone(created);
      }
    }
    if (cleanPath === "/api/notifications/read-all" && method === "PATCH") {
      let updatedCount = 0;
      previewDb.notifications.forEach((n) => {
        if (n.userId === store.session.user.id && !n.isRead) {
          n.isRead = true;
          updatedCount++;
        }
      });
      return { message: "Đã đánh dấu đọc toàn bộ thông báo.", updatedCount };
    }
    const ntRead = cleanPath.match(/^\/api\/notifications\/(\d+)\/read$/);
    if (ntRead && method === "PATCH") {
      const item = previewDb.notifications.find((n) => n.id === Number(ntRead[1]));
      if (item) item.isRead = true;
      return clone(item);
    }
    const ntDel = cleanPath.match(/^\/api\/notifications\/(\d+)$/);
    if (ntDel && method === "DELETE") {
      previewDb.notifications = previewDb.notifications.filter((n) => n.id !== Number(ntDel[1]));
      return null;
    }
  }

  throw new ApiError(`Endpoint xem trước chưa hỗ trợ: ${method} ${path}`, 404);
}

// ============================================================================
// HÀM PUBLIC EXPORT DÙNG TRONG TOÀN BỘ ỨNG DỤNG
// ============================================================================
export async function apiCall(service, path, options = {}) {
  if (isPreviewMode()) {
    return previewRequest(service, path, options);
  }
  return liveRequest(service, path, options);
}

export async function loginLive(usernameOrEmail, password) {
  const data = await liveRequest(
    "auth",
    "/api/auth/login",
    {
      method: "POST",
      public: true,
      body: { usernameOrEmail, password },
    },
    true
  );
  if (!["ADMIN", "TEACHER"].includes(data?.user?.roleName)) {
    throw new ApiError(
      `Tài khoản "${data?.user?.username}" có vai trò ${data?.user?.roleName}. Chỉ ADMIN hoặc TEACHER mới được truy cập Cổng Quản Trị.`,
      403
    );
  }
  saveSession({
    mode: "live",
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    user: data.user,
  });
  return data.user;
}

export function loginPreview(role = "ADMIN") {
  const user =
    role === "TEACHER"
      ? previewDb.users.find((u) => u.username === "gv_an")
      : previewDb.users.find((u) => u.username === "admin");
  saveSession({
    mode: "preview",
    accessToken: "preview-token",
    refreshToken: "preview-refresh",
    user: { ...user },
  });
  return user;
}

export async function logoutCurrentSession() {
  if (!isPreviewMode() && store.session?.refreshToken) {
    try {
      await liveRequest("auth", "/api/auth/logout", {
        method: "POST",
        public: true,
        body: { refreshToken: store.session.refreshToken },
      });
    } catch {
      // Bỏ qua lỗi mạng khi đăng xuất để luôn xóa phiên local
    }
  }
  saveSession(null);
}

export async function loadAllWorkspaceData() {
  const results = await Promise.allSettled([
    apiCall("auth", "/api/roles"),
    apiCall("auth", "/api/users"),
    apiCall("auth", "/api/refresh-tokens"),
    apiCall("learning", "/api/subjects"),
    apiCall("learning", "/api/classrooms"),
    apiCall("learning", "/api/classroom-members"),
    apiCall("learning", "/api/sections"),
    apiCall("learning", "/api/lessons"),
    apiCall("learning", "/api/class-schedules"),
    apiCall("learning", "/api/classroom-assignments"),
    apiCall("exam", "/api/questions"),
    apiCall("exam", "/api/mock-exams"),
    apiCall("exam", "/api/exam-schedules"),
    apiCall("exam", "/api/exam-attempts"),
    apiCall("exam", "/api/leaderboard"),
    apiCall("exam", "/api/topic-stats"),
    apiCall("exam", "/api/notifications"),
  ]);

  const keys = [
    "roles",
    "users",
    "refreshTokens",
    "subjects",
    "classrooms",
    "classroomMembers",
    "sections",
    "lessons",
    "classSchedules",
    "classroomAssignments",
    "questions",
    "mockExams",
    "examSchedules",
    "examAttempts",
    "leaderboard",
    "topicStats",
    "notifications",
  ];

  const errors = [];
  results.forEach((res, i) => {
    if (res.status === "fulfilled" && Array.isArray(res.value)) {
      store.data[keys[i]] = res.value;
    } else if (res.status === "rejected") {
      // Ghi nhận lỗi service đầu tiên mà không làm sập toàn bộ màn hình
      const msg = res.reason?.message || "Lỗi tải dữ liệu";
      if (!errors.includes(msg)) errors.push(msg);
    }
  });

  return errors;
}
