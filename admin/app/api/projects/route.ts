
import { z } from "zod";
import { api, json, parseBody, requirePermission } from "../../../lib/http";
import {
  PROJECT_SCOPE_IDS,
  SCOPES,
  can,
  isScope,
  type Scope,
} from "../../../lib/permissions";
import { Project } from "../../../models/Project";
import { logActivity } from "../../../lib/activity";

const createProjectSchema = z.object({
  title: z.string().trim().min(2).max(200),
  domain: z.string().refine(
    (value) => isScope(value) && PROJECT_SCOPE_IDS.includes(value),
    "Select a valid project domain",
  ),
  description: z.string().trim().max(10000).default(""),
  clientName: z.string().trim().max(200).default(""),
  slug: z.string().trim().min(1).max(220).optional(),
});

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project"
  );
}

async function uniqueSlug(value: string) {
  const base = slugify(value);
  let slug = base;
  let suffix = 2;

  while (await Project.exists({ slug })) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }

  return slug;
}

// GET /api/projects
// Supports ?search=, ?domain= and ?status=
export const GET = api("user", async ({ req, user }) => {
  const params = req.nextUrl.searchParams;

  const search = (params.get("search") ?? "").trim().slice(0, 100);
  const domain = params.get("domain");
  const status = params.get("status");

  const viewableScopes = PROJECT_SCOPE_IDS.filter(
    (scope) => can(user, scope, "view"),
  );

  if (!viewableScopes.length) {
    return json({ projects: [], total: 0 });
  }

  let allowedScopes: Scope[] = viewableScopes;

  if (domain) {
    if (!isScope(domain) || !PROJECT_SCOPE_IDS.includes(domain)) {
      return json({ error: "Invalid domain" }, { status: 400 });
    }

    if (!can(user, domain, "view")) {
      return json({ error: "You do not have access to this domain" }, {
        status: 403,
      });
    }

    allowedScopes = [domain];
  }

  const validStatuses = ["draft", "published", "unpublished"];

  if (status && !validStatuses.includes(status)) {
    return json({ error: "Invalid project status" }, { status: 400 });
  }

  const filter: Record<string, unknown> = {
    domain: { $in: allowedScopes },
  };

  if (status) filter.status = status;

  if (search) {
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: { $regex: escaped, $options: "i" } },
      { clientName: { $regex: escaped, $options: "i" } },
    ];
  }

  const projects = await Project.find(filter)
    .sort({ updatedAt: -1 })
    .limit(100)
    .lean();

  return json({
    total: projects.length,
    projects: projects.map((project) => ({
      id: String(project._id),
      title: project.title,
      slug: project.slug,
      domain: project.domain,
      domainLabel: SCOPES[project.domain as Scope]?.label ?? project.domain,
      status: project.status,
      featured: project.featured,
      clientName: project.clientName ?? "",
      description: project.description ?? "",
      coverUrl: project.coverUrl ?? "",
      updatedAt: project.updatedAt,
      createdAt: project.createdAt,
    })),
  });
});

// POST /api/projects
// New projects are always saved as drafts.
export const POST = api("user", async ({ req, user }) => {
  const input = await parseBody(req, createProjectSchema);

  const domain = input.domain as Scope;

  requirePermission(user, domain, "create");

  const slug = await uniqueSlug(input.slug || input.title);

  const project = await Project.create({
    title: input.title,
    slug,
    domain,
    description: input.description,
    clientName: input.clientName,
    status: "draft",
    featured: false,
    createdBy: user.id,
    updatedBy: user.id,
  });

  await logActivity(user, {
    action: "project.created",
    resourceType: "project",
    resourceId: String(project._id),
    resourceLabel: project.title,
    domain,
  });

  return json(
    {
      message: "Project created successfully",
      project: {
        id: String(project._id),
        title: project.title,
        slug: project.slug,
        domain: project.domain,
        status: project.status,
      },
    },
    { status: 201 },
  );
});
