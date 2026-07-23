async function request(path, options = {}, config = {}) {
  const { redirectOnUnauthorized = true } = config;
  const response = await fetch(path, {
    credentials: "same-origin",
    ...options,
  });

  if (response.status === 401 && redirectOnUnauthorized) {
    window.location.replace("/login.html");
    return null;
  }

  return response;
}

async function readResponseBody(response) {
  const rawBody = await response.text();

  if (!rawBody) {
    return null;
  }

  try {
    return JSON.parse(rawBody);
  } catch {
    return rawBody;
  }
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export async function getItems() {
  const response = await request("/api/articles", { cache: "no-store" });
  if (!response) return [];

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function getAuthStatus() {
  const response = await request("/api/auth-status", { cache: "no-store" }, { redirectOnUnauthorized: false });

  if (!response) {
    return { authenticated: false };
  }

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function login({ username, password } = {}) {
  const response = await request(
    "/api/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
    },
    { redirectOnUnauthorized: false },
  );

  if (!response) {
    return { ok: false, status: 0, message: "network error" };
  }

  const body = await readResponseBody(response);

  if (!response.ok) {
    return {
      ok: false,
      status: response.status,
      ...(body && typeof body === "object" ? body : { message: "authentication failed" }),
    };
  }

  return {
    ok: true,
    status: response.status,
    ...(body && typeof body === "object" ? body : {}),
  };
}

export async function logout() {
  const response = await request(
    "/api/logout",
    {
      method: "POST",
    },
    { redirectOnUnauthorized: false },
  );

  if (!response) {
    return { ok: false, status: 0 };
  }

  const body = await readResponseBody(response);

  return {
    ok: response.ok,
    status: response.status,
    ...(body && typeof body === "object" ? body : {}),
  };
}

export async function updateItem(article) {
  const response = await request("/api/articles/update", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(article),
  });

  if (!response) return;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
}

/**
 * calls api to delete all stored items
 * @returns {promise<void>} awaitable void promise
 */
export async function deleteAllItems() {
  const response = await request(`/api/articles/all`, {
    method: "DELETE",
  });

  if (!response) return;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
}

export async function deleteItem(articleId) {
  const response = await request(`/api/articles/${encodeURIComponent(articleId)}`, {
    method: "DELETE",
  });

  if (!response) return;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
}

export async function uploadArticleImage(file) {
  const dataBase64 = await fileToBase64(file);
  const response = await request("/api/articles/images/upload", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fileName: file?.name,
      contentType: file?.type,
      dataBase64,
    }),
  });

  if (!response) return null;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function getArticleImageBlob(relativePath) {
  const response = await request(`/api/articles/images?path=${encodeURIComponent(relativePath)}`, {
    cache: "force-cache",
  });

  if (!response) return null;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.blob();
}

export async function getUsers() {
  const response = await request("/api/users", { cache: "no-store" });

  if (!response) return [];

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function createUser(user) {
  const response = await request("/api/users", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(user),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function updateUserRole(userId, role) {
  const response = await request(`/api/users/${encodeURIComponent(userId)}/role`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role }),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function updateUserPassword(userId, password) {
  const response = await request(`/api/users/${encodeURIComponent(userId)}/password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ password }),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function deleteUser(userId) {
  const response = await request(`/api/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });

  if (!response) return;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
}
