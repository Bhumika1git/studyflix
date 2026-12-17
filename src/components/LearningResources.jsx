import { useEffect, useState } from "react";
import {
  createResource,
  deleteResource,
  fetchLearningResources,
  isValidResourceUrl,
  updateResource
} from "../utils/resourcesApi";
import LearningResourceCard from "./LearningResourceCard";
import "./LearningResources.css";

const EMPTY_RESOURCE_FORM = {
  title: "",
  subject: "",
  description: "",
  resourceType: "",
  url: ""
};

function getErrorMessage(error) {
  return error instanceof Error
    ? error.message
    : "The resource operation could not be completed. Please try again.";
}

function LearningResources({ canManage = false }) {
  const [resources, setResources] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [formMode, setFormMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ ...EMPTY_RESOURCE_FORM });
  const [formError, setFormError] = useState("");
  const [mutationError, setMutationError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingResourceId, setDeletingResourceId] = useState(null);
  const isMutating = isSaving || deletingResourceId !== null;
  const canStartMutation =
    status !== "loading" && !isMutating && formMode === null;

  useEffect(() => {
    const controller = new AbortController();
    let isActive = true;

    async function loadResources() {
      setStatus("loading");
      setErrorMessage("");

      try {
        const loadedResources = await fetchLearningResources({
          signal: controller.signal
        });
        if (!isActive) return;

        setResources(loadedResources);
        setStatus(loadedResources.length > 0 ? "success" : "empty");
      } catch (error) {
        if (!isActive || controller.signal.aborted) return;

        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Learning resources could not be loaded."
        );
        setStatus("error");
      }
    }

    loadResources();

    return () => {
      isActive = false;
      controller.abort();
    };
  }, [retryCount]);

  const handleAddResource = () => {
    if (!canStartMutation) return;
    setFormData({ ...EMPTY_RESOURCE_FORM });
    setEditingId(null);
    setFormError("");
    setMutationError("");
    setFeedback("");
    setFormMode("create");
  };

  const handleEditResource = (resource) => {
    if (!canStartMutation) return;
    setFormData({
      title: resource.title,
      subject: resource.subject,
      description: resource.description,
      resourceType: resource.resourceType,
      url: resource.url
    });
    setEditingId(resource.id);
    setFormError("");
    setMutationError("");
    setFeedback("");
    setFormMode("edit");
  };

  const handleCancelForm = () => {
    if (isSaving) return;
    setFormMode(null);
    setEditingId(null);
    setFormData({ ...EMPTY_RESOURCE_FORM });
    setFormError("");
    setMutationError("");
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
    setFormError("");
    setMutationError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formMode || isMutating || status === "loading") return;

    const data = Object.fromEntries(
      Object.entries(formData).map(([name, value]) => [name, value.trim()])
    );
    if (Object.values(data).some((value) => !value)) {
      setFormError("Complete every field before saving.");
      return;
    }

    if (!isValidResourceUrl(data.url)) {
      setFormError(
        "Use an http or https URL, or a local PDF path under /resources/."
      );
      return;
    }

    setIsSaving(true);
    setFormError("");
    setMutationError("");
    setFeedback("");

    try {
      if (formMode === "edit") {
        const updatedResource = await updateResource(editingId, data);
        setResources((current) =>
          current.map((resource) =>
            resource.id === editingId ? updatedResource : resource
          )
        );
        setFeedback("Learning resource updated.");
      } else {
        const createdResource = await createResource(data);
        setResources((current) => [...current, createdResource]);
        setStatus("success");
        setErrorMessage("");
        setFeedback("Learning resource added.");
      }

      setFormMode(null);
      setEditingId(null);
      setFormData({ ...EMPTY_RESOURCE_FORM });
    } catch (error) {
      setMutationError(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteResource = async (resource) => {
    if (isMutating) return;
    if (!window.confirm(`Delete "${resource.title}"? This cannot be undone.`)) {
      return;
    }

    setDeletingResourceId(resource.id);
    setMutationError("");
    setFeedback("");

    try {
      await deleteResource(resource.id);
      setResources((current) =>
        current.filter((item) => item.id !== resource.id)
      );
      if (resources.length === 1) setStatus("empty");
      setFeedback("Learning resource deleted.");
    } catch (error) {
      setMutationError(getErrorMessage(error));
    } finally {
      setDeletingResourceId(null);
    }
  };

  return (
    <section
      className="sf-learning-resources"
      aria-labelledby="sf-learning-resources-title"
    >
      <div className="sf-learning-resources-heading">
        <div>
          <p className="sf-learning-resources-kicker">Explore more</p>
          <h2 id="sf-learning-resources-title">Learning Resources</h2>
          <p>Extra notes and references for your study sessions.</p>
        </div>
        {canManage && (
          <button
            className="sf-resource-primary-action"
            type="button"
            onClick={handleAddResource}
            disabled={!canStartMutation}
          >
            Add resource
          </button>
        )}
      </div>

      {canManage && feedback && (
        <p className="sf-resource-feedback" role="status">
          {feedback}
        </p>
      )}

      {canManage && mutationError && (
        <p className="sf-resource-mutation-error" role="alert">
          {mutationError}
        </p>
      )}

      {canManage && formMode && (
        <form className="sf-resource-form" onSubmit={handleSubmit}>
          <h3>
            {formMode === "edit" ? "Edit resource" : "Add a learning resource"}
          </h3>

          {formError && (
            <p className="sf-resource-form-error" role="alert">
              {formError}
            </p>
          )}

          <label htmlFor="sf-resource-title">
            Title
            <input
              id="sf-resource-title"
              name="title"
              type="text"
              value={formData.title}
              onChange={handleFormChange}
              maxLength="120"
              required
              disabled={isSaving}
            />
          </label>

          <label htmlFor="sf-resource-subject">
            Subject
            <input
              id="sf-resource-subject"
              name="subject"
              type="text"
              value={formData.subject}
              onChange={handleFormChange}
              maxLength="80"
              required
              disabled={isSaving}
            />
          </label>

          <label htmlFor="sf-resource-description">
            Description
            <textarea
              id="sf-resource-description"
              name="description"
              value={formData.description}
              onChange={handleFormChange}
              maxLength="500"
              rows="3"
              required
              disabled={isSaving}
            />
          </label>

          <label htmlFor="sf-resource-type">
            Resource type
            <input
              id="sf-resource-type"
              name="resourceType"
              type="text"
              value={formData.resourceType}
              onChange={handleFormChange}
              maxLength="60"
              required
              disabled={isSaving}
            />
          </label>

          <label htmlFor="sf-resource-url">
            URL
            <input
              id="sf-resource-url"
              name="url"
              type="text"
              inputMode="url"
              value={formData.url}
              onChange={handleFormChange}
              required
              disabled={isSaving}
              placeholder="https://example.com/resource"
              autoCapitalize="none"
              spellCheck={false}
            />
            <span className="sf-resource-url-help">
              Local study notes use a path such as /resources/java-collections.pdf.
            </span>
          </label>

          <div className="sf-resource-form-actions">
            <button
              className="sf-resource-primary-action"
              type="submit"
              disabled={
                isSaving ||
                deletingResourceId !== null ||
                status === "loading"
              }
            >
              {isSaving
                ? "Saving…"
                : formMode === "edit"
                  ? "Save changes"
                  : "Add resource"}
            </button>
            <button
              className="sf-resource-secondary-action"
              type="button"
              onClick={handleCancelForm}
              disabled={isSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {status === "loading" && (
        <p className="sf-resources-message" role="status">
          Loading learning resources…
        </p>
      )}

      {status === "error" && (
        <div className="sf-resources-message sf-resources-error" role="alert">
          <p>{errorMessage}</p>
          <button
            type="button"
            onClick={() => setRetryCount((count) => count + 1)}
            disabled={formMode !== null || isMutating}
          >
            Try again
          </button>
        </div>
      )}

      {status === "empty" && (
        <p className="sf-resources-message" role="status">
          No learning resources are available right now.
        </p>
      )}

      {status === "success" && (
        <div className="sf-resources-grid">
          {resources.map((resource) => (
            <LearningResourceCard
              key={resource.id}
              resource={resource}
              canManage={canManage}
              onEdit={handleEditResource}
              onDelete={handleDeleteResource}
              disabled={!canStartMutation}
              isDeleting={deletingResourceId === resource.id}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default LearningResources;
