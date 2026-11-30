
import { notFound } from "next/navigation";
import { connectDb } from "../../../../lib/db";
import { getSessionUser } from "../../../../lib/session";
import { can, isScope, PROJECT_SCOPE_IDS } from "../../../../lib/permissions";
import { Project } from "../../../../models/Project";
import EditProjectForm from "../../../../components/EditProjectForm";

export const metadata = {
  title: "Edit Project",
};

type PageProps = {
  params: Promise<{ id: string }>;
};

const domains = [
  { value: "product-design", label: "Product Design" },
  { value: "graphic-design", label: "Graphic Design" },
  { value: "ui-ux-web", label: "UI/UX & Web" },
  { value: "marketing", label: "Marketing" },
  { value: "video-generation", label: "Video Generation" },
];

export default async function EditProjectPage({ params }: PageProps) {
  const user = await getSessionUser();

  if (!user) {
    notFound();
  }

  const { id } = await params;

  if (!/^[a-f\d]{24}$/i.test(id)) {
    notFound();
  }

  await connectDb();

  const project = await Project.findById(id).lean();

  if (!project) {
    notFound();
  }

  const scope = project.domain;

  const canEdit =
    isScope(scope) &&
    PROJECT_SCOPE_IDS.includes(scope) &&
    can(user, scope, "edit");

  if (!canEdit) {
    notFound();
  }

  const initial = {
    id: String(project._id),
    title: project.title,
    slug: project.slug,
    domain: project.domain,
    clientName: project.clientName ?? "",
    description: project.description ?? "",
    featured: project.featured,
    status: project.status,
  };

  return (
    <main className="page">
      <header className="page__header">
        <p className="eyebrow">PROJECTS / EDIT</p>
        <h1>Edit project</h1>
        <p>Update the project information and save your changes.</p>
      </header>

      <EditProjectForm domains={domains} initial={initial} />
    </main>
  );
}
