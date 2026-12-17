import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import LearningResources from "../components/LearningResources";

const resourcesApi = vi.hoisted(() => ({
  createResource: vi.fn(),
  deleteResource: vi.fn(),
  fetchLearningResources: vi.fn(),
  isLocalResourcePdfUrl: vi.fn(
    (url) => typeof url === "string" && url.startsWith("/resources/")
  ),
  isValidResourceUrl: vi.fn(
    (url) =>
      typeof url === "string" &&
      (url.startsWith("/resources/") || /^https?:\/\//.test(url))
  ),
  updateResource: vi.fn()
}));

vi.mock("../utils/resourcesApi", () => resourcesApi);

const existingResource = {
  id: "resource-1",
  title: "Java Collections",
  subject: "Java",
  description: "Collections framework study notes.",
  resourceType: "Notes",
  url: "/resources/java-collections.pdf",
  createdAt: "2026-12-10"
};

function renderResources(props = {}) {
  return render(
    <MemoryRouter>
      <LearningResources {...props} />
    </MemoryRouter>
  );
}

describe("LearningResources", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resourcesApi.fetchLearningResources.mockResolvedValue([existingResource]);
    resourcesApi.createResource.mockImplementation(async (resource) => ({
      ...resource,
      id: "resource-2"
    }));
    resourcesApi.updateResource.mockImplementation(async (id, resource) => ({
      ...resource,
      id
    }));
    resourcesApi.deleteResource.mockResolvedValue(undefined);
  });

  it("renders resources returned by the API", async () => {
    renderResources();

    expect(
      await screen.findByRole("heading", { name: "Java Collections" })
    ).toBeInTheDocument();
    expect(screen.getByText("Collections framework study notes.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /read notes/i })).toHaveAttribute(
      "href",
      expect.stringContaining("/notes?")
    );
  });

  it("shows a loading state while the resource request is pending", () => {
    resourcesApi.fetchLearningResources.mockReturnValue(new Promise(() => {}));

    renderResources();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading learning resources"
    );
  });

  it("shows a load error and retries the request", async () => {
    const user = userEvent.setup();
    resourcesApi.fetchLearningResources
      .mockRejectedValueOnce(new Error("Resources unavailable."))
      .mockResolvedValueOnce([existingResource]);

    renderResources();

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Resources unavailable."
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(
      await screen.findByRole("heading", { name: "Java Collections" })
    ).toBeInTheDocument();
    expect(resourcesApi.fetchLearningResources).toHaveBeenCalledTimes(2);
  });

  it("lets an admin create, edit, and delete resources without network access", async () => {
    const user = userEvent.setup();
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    renderResources({ canManage: true });

    await screen.findByRole("heading", { name: "Java Collections" });
    await user.click(screen.getByRole("button", { name: "Add resource" }));

    let form = screen.getByRole("heading", {
      name: "Add a learning resource"
    }).closest("form");
    await user.type(within(form).getByLabelText("Title"), "React Hooks");
    await user.type(within(form).getByLabelText("Subject"), "React");
    await user.type(
      within(form).getByLabelText("Description"),
      "Hooks study notes."
    );
    await user.type(within(form).getByLabelText("Resource type"), "Notes");
    await user.type(
      within(form).getByLabelText(/URL/),
      "/resources/react-hooks.pdf"
    );
    await user.click(
      within(form).getByRole("button", { name: "Add resource" })
    );

    expect(await screen.findByText("Learning resource added.")).toBeInTheDocument();
    expect(resourcesApi.createResource).toHaveBeenCalledWith({
      title: "React Hooks",
      subject: "React",
      description: "Hooks study notes.",
      resourceType: "Notes",
      url: "/resources/react-hooks.pdf"
    });
    expect(
      screen.getByRole("heading", { name: "React Hooks" })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Edit Java Collections" })
    );
    form = screen.getByRole("heading", { name: "Edit resource" }).closest("form");
    const titleInput = within(form).getByLabelText("Title");
    await user.clear(titleInput);
    await user.type(titleInput, "Updated Java Collections");
    await user.click(
      within(form).getByRole("button", { name: "Save changes" })
    );

    expect(await screen.findByText("Learning resource updated.")).toBeInTheDocument();
    expect(resourcesApi.updateResource).toHaveBeenCalledWith(
      "resource-1",
      expect.objectContaining({ title: "Updated Java Collections" })
    );

    const updatedHeading = screen.getByRole("heading", {
      name: "Updated Java Collections"
    });
    await user.click(
      screen.getByRole("button", {
        name: "Delete Updated Java Collections"
      })
    );
    expect(confirmSpy).toHaveBeenCalled();
    await waitFor(() => expect(updatedHeading).not.toBeInTheDocument());
    expect(resourcesApi.deleteResource).toHaveBeenCalledWith("resource-1");
  });
});
