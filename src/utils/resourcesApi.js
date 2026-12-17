const RESOURCES_ENDPOINT =
  "https://6b2183568adfc6ddf4fcdd10.mockapi.io/resources";

const JSON_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json"
};

function readText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function readApiId(value) {
  if (typeof value === "string") return value.trim();
  return typeof value === "number" && Number.isFinite(value)
    ? String(value)
    : "";
}

export function isLocalResourcePdfUrl(value) {
  const rawUrl = readText(value);
  return /^\/resources\/[a-z0-9][a-z0-9._-]*\.pdf$/i.test(rawUrl);
}

export function isValidResourceUrl(value) {
  const rawUrl = readText(value);
  if (isLocalResourcePdfUrl(rawUrl)) return true;

  try {
    const url = new URL(rawUrl);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function readResourceUrl(value) {
  const rawUrl = readText(value);
  if (!rawUrl) return "";
  if (isLocalResourcePdfUrl(rawUrl)) return rawUrl;

  try {
    const url = new URL(rawUrl);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.href
      : "";
  } catch {
    return "";
  }
}

function normalizeResource(resource, occurrences) {
  const title = readText(resource.title);
  const subject = readText(resource.subject);
  const description = readText(resource.description);
  const resourceType = readText(resource.resourceType);
  const url = readResourceUrl(resource.url);
  const createdAt = readText(resource.createdAt);
  const apiId = readApiId(resource.id);
  const identity = [
    title,
    subject,
    description,
    resourceType,
    url,
    createdAt
  ].join("|");
  let id = apiId;

  if (!id) {
    const baseId = `resource:${identity || "unknown"}`;
    const occurrence = occurrences.get(baseId) || 0;
    occurrences.set(baseId, occurrence + 1);
    id = occurrence === 0 ? baseId : `${baseId}#${occurrence + 1}`;
  }

  return {
    id,
    title: title || "Untitled resource",
    subject: subject || "General",
    description: description || "No description provided.",
    resourceType: resourceType || "Resource",
    url,
    createdAt
  };
}

async function sendRequest(path, options, operation) {
  const { signal, ...requestOptions } = options;
  let response;

  try {
    response = await fetch(`${RESOURCES_ENDPOINT}${path}`, {
      ...requestOptions,
      signal
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(
      `Unable to ${operation}. Check your connection and retry.`,
      { cause: error }
    );
  }

  if (!response.ok) {
    throw new Error(`${operation} failed (HTTP ${response.status}).`);
  }

  return response;
}

async function readResponseJson(response, operation, signal) {
  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new Error(`${operation} returned invalid JSON.`, {
      cause: error
    });
  }

  return payload;
}

function normalizeMutationResponse(payload, operation, expectedId) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error(`${operation} returned an invalid resource.`);
  }

  const apiId = readApiId(payload.id);
  if (!apiId) {
    throw new Error(`${operation} response did not include a valid resource ID.`);
  }
  if (expectedId !== undefined && apiId !== expectedId) {
    throw new Error(`${operation} response did not preserve the resource ID.`);
  }

  return normalizeResource(payload, new Map());
}

export async function fetchLearningResources({ signal } = {}) {
  const response = await sendRequest(
    "",
    { method: "GET", headers: { Accept: "application/json" }, signal },
    "Load learning resources"
  );
  const payload = await readResponseJson(
    response,
    "Loading learning resources",
    signal
  );

  if (!Array.isArray(payload)) {
    throw new Error("The learning resources response was not a list.");
  }

  if (
    payload.some(
      (resource) =>
        !resource || typeof resource !== "object" || Array.isArray(resource)
    )
  ) {
    throw new Error("The learning resources response contains an invalid record.");
  }

  const apiIds = payload.map((resource) => readApiId(resource.id)).filter(Boolean);
  if (new Set(apiIds).size !== apiIds.length) {
    throw new Error("The learning resources response contains duplicate IDs.");
  }

  const occurrences = new Map();
  return payload.map((resource) => normalizeResource(resource, occurrences));
}

export async function createResource(data) {
  const response = await sendRequest(
    "",
    {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(data)
    },
    "Create learning resource"
  );
  const payload = await readResponseJson(
    response,
    "Creating learning resource"
  );

  return normalizeMutationResponse(payload, "Create", undefined);
}

export async function updateResource(id, data) {
  const resourceId = readApiId(id);
  if (!resourceId) {
    throw new TypeError("A valid resource ID is required to update a resource.");
  }

  const response = await sendRequest(
    `/${encodeURIComponent(resourceId)}`,
    {
      method: "PUT",
      headers: JSON_HEADERS,
      body: JSON.stringify(data)
    },
    "Update learning resource"
  );
  const payload = await readResponseJson(
    response,
    "Updating learning resource"
  );

  return normalizeMutationResponse(payload, "Update", resourceId);
}

export async function deleteResource(id) {
  const resourceId = readApiId(id);
  if (!resourceId) {
    throw new TypeError("A valid resource ID is required to delete a resource.");
  }

  await sendRequest(
    `/${encodeURIComponent(resourceId)}`,
    {
      method: "DELETE",
      headers: { Accept: "application/json" }
    },
    "Delete learning resource"
  );
}
