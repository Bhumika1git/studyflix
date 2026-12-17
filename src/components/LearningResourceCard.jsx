import { Link } from "react-router-dom";
import { isLocalResourcePdfUrl } from "../utils/resourcesApi";

function LearningResourceCard({
  resource,
  canManage = false,
  onEdit,
  onDelete,
  disabled = false,
  isDeleting = false
}) {
  return (
    <article className="sf-resource-card">
      <div className="sf-resource-card-meta">
        <span>{resource.subject}</span>
        <span>{resource.resourceType}</span>
      </div>

      <h3>{resource.title}</h3>
      <p className="sf-resource-description">{resource.description}</p>

      {resource.createdAt && (
        <p className="sf-resource-date">Added {resource.createdAt}</p>
      )}

      {resource.url ? (
        isLocalResourcePdfUrl(resource.url) ? (
          <Link
            className="sf-resource-link"
            to={`/notes?${new URLSearchParams({
              url: resource.url,
              title: resource.title
            }).toString()}`}
          >
            Read notes <span aria-hidden="true">↗</span>
          </Link>
        ) : (
          <a
            className="sf-resource-link"
            href={resource.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open resource <span aria-hidden="true">↗</span>
          </a>
        )
      ) : (
        <span className="sf-resource-link-unavailable">Link unavailable</span>
      )}

      {canManage && (
        <div className="sf-resource-card-actions">
          <button
            className="sf-resource-secondary-action"
            type="button"
            onClick={() => onEdit(resource)}
            disabled={disabled}
            aria-label={`Edit ${resource.title}`}
          >
            Edit
          </button>
          <button
            className="sf-resource-delete-action"
            type="button"
            onClick={() => onDelete(resource)}
            disabled={disabled || isDeleting}
            aria-label={`${isDeleting ? "Deleting" : "Delete"} ${resource.title}`}
          >
            {isDeleting ? "Deleting…" : "Delete"}
          </button>
        </div>
      )}
    </article>
  );
}

export default LearningResourceCard;
