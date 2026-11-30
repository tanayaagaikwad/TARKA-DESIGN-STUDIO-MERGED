
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Domain = {
  value: string;
  label: string;
};

type ProjectFormProps = {
  domains: Domain[];
};

export default function ProjectForm({ domains }: ProjectFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState(domains[0]?.value ?? "");
  const [clientName, setClientName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const slug = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!title.trim()) {
      setError("Please enter a project title.");
      return;
    }

    if (!domain) {
      setError("Please select a domain.");
      return;
    }

    if (!description.trim()) {
      setError("Please enter a project description.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          domain,
          description: description.trim(),
          clientName: clientName.trim(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to create project.");
      }

      setSuccess("Project saved successfully as a draft.");

      router.push("/dashboard/projects");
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
        <h2>Project Information</h2>
        <p>
          Enter the basic details of your project. You can add media and
          customize the project layout later.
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
          <label htmlFor="project-title">Project Title *</label>
          <input
            id="project-title"
            type="text"
            placeholder="e.g. Modern Furniture Collection"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="project-domain">Select Domain *</label>
          <select
            id="project-domain"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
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
          <label htmlFor="project-client">Client Name</label>
          <input
            id="project-client"
            type="text"
            placeholder="Enter client or brand name"
            value={clientName}
            onChange={(event) => setClientName(event.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="project-slug">Project URL Slug</label>
          <input
            id="project-slug"
            type="text"
            value={slug}
            readOnly
          />
          <small>Generated automatically from the project title.</small>
        </div>
      </div>

      <div className="field project-form__description">
        <label htmlFor="project-description">Project Description *</label>
        <textarea
          id="project-description"
          placeholder="Describe the project, its purpose and important details..."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={6}
          required
        />
      </div>

      <div className="project-form__footer">
        <p>
          <span className="status-badge">Draft</span>
          {" "}This project will not be published automatically.
        </p>

        <button
          type="submit"
          className="btn btn--primary"
          disabled={loading}
        >
          {loading ? "Saving..." : "Save as Draft"}
        </button>
      </div>
    </form>
  );
}
