
import { redirect } from "next/navigation";
import Link from "next/link";

import { requireUser } from "../../../../lib/session";
import {
  can,
  PROJECT_SCOPE_IDS,
  SCOPES,
  type Scope,
} from "../../../../lib/permissions";
import { PageHead } from "../../../../components/ui";
import ProjectForm from "../../../../components/ProjectForm";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const user = await requireUser();

  const allowedScopes = PROJECT_SCOPE_IDS.filter((scope) =>
    can(user, scope, "create"),
  );

  if (allowedScopes.length === 0) {
    redirect("/dashboard/projects");
  }

  const domains = allowedScopes.map((scope) => ({
    value: scope,
    label: SCOPES[scope as Scope]?.label ?? scope,
  }));

  return (
    <div className="page">
      <PageHead
        eyebrow="PORTFOLIO MANAGEMENT"
        title="Create New Project"
        actions={
          <Link
            href="/dashboard/projects"
            className="btn"
          >
            Back to Projects
          </Link>
        }
      >
        Add a project to one of your permitted portfolio domains.
      </PageHead>

      <ProjectForm domains={domains} />
    </div>
  );
}
