
import Link from "next/link";
import { connectDb } from "../../../lib/db";
import { Project } from "../../../models/Project";
import { requireUser } from "../../../lib/session";
import {
  can,
  isScope,
  PROJECT_SCOPE_IDS,
  SCOPES,
  type Scope,
} from "../../../lib/permissions";
import { PageHead, StatCard, EmptyState } from "../../../components/ui";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const user = await requireUser();
  await connectDb();

  const allowedScopes = PROJECT_SCOPE_IDS.filter((scope) =>
    can(user, scope, "view"),
  );

  const projects =
    allowedScopes.length > 0
      ? await Project.find({ domain: { $in: allowedScopes } })
          .sort({ updatedAt: -1 })
          .limit(100)
          .lean()
      : [];

  const total = projects.length;
  const published = projects.filter(
    (project) => project.status === "published",
  ).length;
  const drafts = projects.filter(
    (project) => project.status === "draft",
  ).length;
  const unpublished = projects.filter(
    (project) => project.status === "unpublished",
  ).length;

  const canCreateProject = allowedScopes.some((scope) =>
    can(user, scope, "create"),
  );

  return (
    <div className="page">
      <PageHead
        eyebrow="PORTFOLIO MANAGEMENT"
        title="Projects"
        actions={
          canCreateProject ? (
            <Link
              href="/dashboard/projects/new"
              className="btn btn--primary"
            >
              + New Project
            </Link>
          ) : undefined
        }
      >
        Manage portfolio projects across all your design domains.
      </PageHead>

      <div className="grid grid--4">
        <StatCard label="Total Projects" value={total} />
        <StatCard label="Published" value={published} />
        <StatCard label="Drafts" value={drafts} />
        <StatCard label="Unpublished" value={unpublished} />
      </div>

      <section className="card" style={{ marginTop: 24 }}>
        <div className="section-heading">
          <div>
            <h2>All Projects</h2>
            <p>Recently updated portfolio projects.</p>
          </div>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            title="No projects yet"
            text="Create your first portfolio project to get started."
          />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Domain</th>
                  <th>Status</th>
                  <th>Last Updated</th>
                </tr>
              </thead>

              <tbody>
                {projects.map((project) => (
                  <tr key={String(project._id)}>
                    <td>
                      <strong>{project.title}</strong>
                      <div className="muted">{project.slug}</div>
                    </td>

                    <td>
                      {SCOPES[project.domain as Scope]?.label ??
                        project.domain}
                    </td>

                    <td>
                      <span className="status-badge">
                        {project.status}
                      </span>
                    </td>

                    <td>
                      {new Date(project.updatedAt).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        },
                      )}
                    </td>
                    <td>
{isScope(project.domain) &&
  PROJECT_SCOPE_IDS.includes(project.domain as Scope) &&
  can(user, project.domain as Scope, "edit") && (    <Link
      href={`/dashboard/projects/${project._id}`}
      className="btn btn--sm"
    >
      Edit
    </Link>
  )}
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
