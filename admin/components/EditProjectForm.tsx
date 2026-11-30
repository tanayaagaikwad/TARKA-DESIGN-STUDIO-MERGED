
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Domain = {
  value: string;
  label: string;
};

type ProjectData = {
  id: string;
  title: string;
  slug: string;
  domain: string;
  clientName: string;
  description: string;
  featured: boolean;
  status: string;
};

export default function EditProjectForm({
  domains,
  initial,
}: {
  domains: Domain[];
  initial: ProjectData;
}) {
  const router = useRouter();

  const [title, setTitle] = useState(initial.title);
  const [slug, setSlug] = useState(initial.slug);
  const [domain, setDomain] = useState(initial.domain);
  const [clientName, setClientName] = useState(initial.clientName);
  const [description, setDescription] = useState(initial.description);
  const [featured, setFeatured] = useState(initial.featured);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!title.trim() || !description.trim() || !domain) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/projects/${initial.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim(),
          domain,
          clientName: clientName.trim(),
          description: description.trim(),
          featured,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to update project.");
      }

      setSuccess("Project updated successfully.");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card project-form">
      <div className="project-form__heading">
        <h2>Edit Project Information</h2>
        <p>
          Update your project details. Changes are saved to the database.
        </p>
      </div>

      {error && (
        <div className="project-form__message project-form__message--error">
          {error}
        </div>
      )}

      {success && (
        <div className="project-form__message project-form__message--success">
          {success}
        </div>
      )}

      <div className="project-form__grid">
        <div className="field">
          <label htmlFor="edit-title">Project Title *</label>
          <input
            id="edit-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="edit-domain">Domain *</label>
          <select
            id="edit-domain"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            required
          >
            {domains.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="edit-client">Client Name</label>
          <input
            id="edit-client"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            maxLength={200}
          />
        </div>

        <div className="field">
          <label htmlFor="edit-slug">Project URL Slug</label>
          <input
            id="edit-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            maxLength={220}
          />
          <small>Used in the project's URL.</small>
        </div>
      </div>

      <div className="field project-form__description">
        <label htmlFor="edit-description">Project Description *</label>
        <textarea
          id="edit-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={6}
          maxLength={10000}
          required
        />
      </div>

      <div className="field">
        <label>
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
          />
          {" "}Mark as featured project
        </label>
      </div>

      <div className="project-form__footer">
        <p>
          <span className="status-badge">{initial.status}</span>
          {" "}Publication status is managed separately.
        </p>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={loading}
        >
          {loading ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </form>
  );
}
