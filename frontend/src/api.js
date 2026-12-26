const URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8003";

export async function api(path, method = "GET", body, token) {
  const res = await fetch(URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) {
    const err = new Error(data.detail?.[0]?.msg || data.detail);
    err.status = res.status;
    throw err;
  }
  return data;
}