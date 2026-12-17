import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import StudyFlixLogo from "../components/StudyFlixLogo";
import ThemeToggle from "../components/ThemeToggle";
import LearningResources from "../components/LearningResources";
import { loadAdminDemoCatalog, saveAdminDemoCatalog } from "../utils/adminDemoCatalog";
import "../styles/admin.css";

const EMPTY_FORM = {
  title: "",
  category: "",
  level: "",
  description: "",
  status: "Draft"
};

function Admin() {
  const [initialData] = useState(loadAdminDemoCatalog);
  const [catalog, setCatalog] = useState(initialData.catalog);
  const [storageError, setStorageError] = useState(initialData.error);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [feedback, setFeedback] = useState("");

  const categories = useMemo(
    () => [...new Set(catalog.map((course) => course.category))].sort(),
    [catalog]
  );
  const filteredCatalog = useMemo(() => {
    const query = search.trim().toLowerCase();
    return catalog.filter((course) => {
      const matchesSearch =
        !query ||
        [course.title, course.category, course.level, course.description]
          .some((value) => value.toLowerCase().includes(query));
      return matchesSearch &&
        (categoryFilter === "All categories" || course.category === categoryFilter);
    });
  }, [catalog, categoryFilter, search]);

  const updateCatalog = (nextCatalog, message) => {
    try {
      saveAdminDemoCatalog(nextCatalog);
      setCatalog(nextCatalog);
      setStorageError("");
      setFeedback(message);
      return true;
    } catch (error) {
      console.error("Unable to save the isolated admin demo catalogue:", error);
      setStorageError("Changes could not be saved in this browser. Your current catalogue was kept.");
      setFeedback("");
      return false;
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const entry = {
      ...form,
      title: form.title.trim(),
      category: form.category.trim(),
      level: form.level.trim(),
      description: form.description.trim()
    };

    if (!entry.title || !entry.category || !entry.level || !entry.description) {
      setFeedback("Complete every field before saving.");
      return;
    }

    if (editingId) {
      const nextCatalog = catalog.map((course) =>
        course.id === editingId ? { ...course, ...entry } : course
      );
      if (updateCatalog(nextCatalog, "Demo catalogue entry updated.")) resetForm();
      return;
    }

    let id = `admin-demo-${Date.now()}`;
    while (catalog.some((course) => course.id === id)) {
      id = `admin-demo-${Date.now()}-${catalog.length + 1}`;
    }
    const nextCatalog = [...catalog, { ...entry, id }];
    if (updateCatalog(nextCatalog, "Demo catalogue entry created.")) resetForm();
  };

  const handleEdit = (course) => {
    setEditingId(course.id);
    setForm({
      title: course.title,
      category: course.category,
      level: course.level,
      description: course.description,
      status: course.status
    });
    setFeedback("");
  };

  const handleDelete = (course) => {
    if (!window.confirm(`Remove "${course.title}" from this local demo catalogue?`)) return;
    const nextCatalog = catalog.filter((item) => item.id !== course.id);
    if (updateCatalog(nextCatalog, "Demo catalogue entry removed.")) {
      if (editingId === course.id) resetForm();
    }
  };

  return (
    <div className="admin-page">
      <header className="admin-navbar">
        <StudyFlixLogo className="sf-brand" />
        <nav aria-label="Admin demo navigation">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/learning">Learning</Link>
        </nav>
        <ThemeToggle />
      </header>

      <main className="admin-content">
        <header className="admin-intro">
          <p className="admin-kicker">StudyFlix / Admin prototype</p>
          <h1>Content catalogue</h1>
          <p>
            Course-catalogue edits are local demo copies. Resource management
            below updates the shared MockAPI catalogue.
          </p>
          <p className="admin-demo-notice" role="note">
            Demo only: the route is not protected, and resource management
            does not enforce administrator authorization.
          </p>
        </header>

        {storageError && <p className="admin-message admin-error" role="alert">{storageError}</p>}
        {feedback && <p className="admin-message" role="status">{feedback}</p>}

        <div className="admin-workspace">
          <section className="admin-catalogue" aria-labelledby="admin-catalogue-title">
            <div className="admin-section-heading">
              <div>
                <p className="admin-kicker">Local demo records</p>
                <h2 id="admin-catalogue-title">Course catalogue</h2>
              </div>
              <span className="admin-record-count">{filteredCatalog.length} shown</span>
            </div>

            <div className="admin-filters">
              <label>
                <span>Search catalogue</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Title, category, or level"
                />
              </label>
              <label>
                <span>Filter by category</span>
                <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                  <option>All categories</option>
                  {categories.map((category) => <option key={category}>{category}</option>)}
                </select>
              </label>
            </div>

            {filteredCatalog.length ? (
              <div className="admin-course-list">
                {filteredCatalog.map((course) => (
                  <article className="admin-course-item" key={course.id}>
                    <div className="admin-course-copy">
                      <div className="admin-course-meta">
                        <span>{course.category}</span>
                        <span className={`admin-status admin-status-${course.status.toLowerCase()}`}>
                          {course.status}
                        </span>
                      </div>
                      <h3>{course.title}</h3>
                      <p>{course.level}</p>
                      <p>{course.description}</p>
                    </div>
                    <div className="admin-course-actions">
                      <button type="button" onClick={() => handleEdit(course)}>Edit demo copy</button>
                      <button type="button" className="admin-delete-button" onClick={() => handleDelete(course)}>
                        Remove from demo
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="admin-empty">
                <h3>No matching demo courses</h3>
                <p>Try a different search or add a new local demo entry.</p>
              </div>
            )}
          </section>

          <section className="admin-editor" aria-labelledby="admin-editor-title">
            <p className="admin-kicker">{editingId ? "Edit demo copy" : "Create a demo record"}</p>
            <h2 id="admin-editor-title">{editingId ? "Update course" : "Add course"}</h2>
            <form onSubmit={handleSubmit}>
              <label>
                <span>Course title</span>
                <input
                  required
                  maxLength="100"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                />
              </label>
              <label>
                <span>Category</span>
                <input
                  required
                  maxLength="60"
                  value={form.category}
                  onChange={(event) => setForm({ ...form, category: event.target.value })}
                />
              </label>
              <label>
                <span>Level</span>
                <input
                  required
                  maxLength="60"
                  value={form.level}
                  onChange={(event) => setForm({ ...form, level: event.target.value })}
                />
              </label>
              <label>
                <span>Description</span>
                <textarea
                  required
                  maxLength="300"
                  rows="4"
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </label>
              <label>
                <span>Catalogue status</span>
                <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
                  <option>Draft</option>
                  <option>Published</option>
                </select>
              </label>
              <div className="admin-form-actions">
                <button className="admin-save-button" type="submit">
                  {editingId ? "Save demo changes" : "Add demo course"}
                </button>
                {editingId && <button className="admin-cancel-button" type="button" onClick={resetForm}>Cancel edit</button>}
              </div>
            </form>
          </section>
        </div>

        <LearningResources canManage />
      </main>
    </div>
  );
}

export default Admin;
