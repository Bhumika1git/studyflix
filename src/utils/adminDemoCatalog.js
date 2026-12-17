import { COURSES } from "../data/coursesData";

const STORAGE_KEY = "studyflix_admin_demo_catalog_v1";

function createSeedCatalog() {
  return COURSES.map((course) => ({
    id: course.id,
    title: course.title,
    category: course.category,
    level: course.level,
    description: course.tagline || course.description,
    status: "Published"
  }));
}

function isValidCatalog(catalog) {
  return (
    Array.isArray(catalog) &&
    new Set(catalog.map((course) => course?.id)).size === catalog.length &&
    catalog.every(
      (course) =>
        course &&
        typeof course.id === "string" &&
        typeof course.title === "string" &&
        typeof course.category === "string" &&
        typeof course.level === "string" &&
        typeof course.description === "string" &&
        ["Draft", "Published"].includes(course.status)
    )
  );
}

export function loadAdminDemoCatalog() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const catalog = createSeedCatalog();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
      return { catalog, error: "" };
    }

    const catalog = JSON.parse(raw);
    if (!isValidCatalog(catalog)) {
      throw new TypeError("The saved demo catalogue has an unsupported format.");
    }
    return { catalog, error: "" };
  } catch (error) {
    console.error("Unable to load the isolated admin demo catalogue:", error);
    return {
      catalog: [],
      error: "The demo catalogue could not be loaded or saved in this browser."
    };
  }
}

export function saveAdminDemoCatalog(catalog) {
  if (!isValidCatalog(catalog)) {
    throw new TypeError("Cannot save an invalid demo catalogue.");
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(catalog));
}
