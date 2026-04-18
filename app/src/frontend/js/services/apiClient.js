async function request(path, options = {}, config = {}) {
  const { redirectOnUnauthorized = true } = config;
  const response = await fetch(path, options);

  if (response.status === 401 && redirectOnUnauthorized) {
    window.location.replace("/login.html");
    return null;
  }

  return response;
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

  if (!response) return null;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}

export async function updateUserRole(userId, role) {
  const response = await request(`/api/users/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ role }),
  });

  if (!response) return null;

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

  if (!response) return null;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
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

export async function login(credentials) {
  const response = await request(
    "/api/login",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    },
    { redirectOnUnauthorized: false },
  );

  if (!response) {
    return { ok: false, status: 0, message: "authentication failed" };
  }

  if (response.ok) {
    return { ok: true, status: response.status };
  }

  let message = "authentication failed";
  try {
    const payload = await response.json();
    if (payload?.message) {
      message = payload.message;
    }
  } catch {
    // Keep default message if response body is not JSON.
  }

  return { ok: false, status: response.status, message };
}

export async function logout() {
  const response = await request("/api/logout", {
    method: "POST",
  });

  if (!response) return;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }
}

export async function getAuthStatus() {
  const response = await request("/api/auth-status", { cache: "no-store" });
  if (!response) return null;

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  return await response.json();
}
