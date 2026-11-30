
import { z } from "zod";
import { Types } from "mongoose";

import {
  api,
  json,
  parseBody,
  requirePermission,
  invalidId,
  HttpError,
} from "../../../../lib/http";

import {
  PROJECT_SCOPE_IDS,
  SCOPES,
  isScope,
  type Scope,
} from "../../../../lib/permissions";

import { Project } from "../../../../models/Project";
import { logActivity } from "../../../../lib/activity";

const updateProjectSchema = z
  .object({
    title: z.string().trim().min(2).max(200).optional(),

    domain: z.string().refine(
      (value) =>
        isScope(value) && PROJECT_SCOPE_IDS.includes(value),
      "Select a valid project domain",
    ).optional(),

    description: z.string().trim().max(10000).optional(),

    clientName: z.string().trim().max(200).optional(),

    slug: z.string().trim().min(1).max(220).optional(),

    featured: z.boolean().optional(),

    status: z.enum(["published", "unpublished"]).optional(),
  })
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided",
  );

function slugify(value: string) {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project"
  );
}

async function uniqueSlug(value: string, currentId: string) {
  const base = slugify(value);
  let slug = base;
  let suffix = 2;

  while (
    await Project.exists({
      slug,
      _id: { $ne: currentId },
    })
  ) {
    slug = `${base}-${suffix}`;
    suffix++;
  }

  return slug;
}

function projectResponse(project: any) {
  return {
    id: String(project._id),
    title: project.title,
    slug: project.slug,
    domain: project.domain,
    domainLabel:
      SCOPES[project.domain as Scope]?.label ?? project.domain,
    status: project.status,
    featured: project.featured,
    order: project.order,
    clientName: project.clientName ?? "",
    description: project.description ?? "",
    coverUrl: project.coverUrl ?? "",
    details: project.details ?? {},
    publishedAt: project.publishedAt ?? null,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

// GET /api/projects/[id]
// Fetch one project.
export const GET = api<{ id: string }>(
  "user",
  async ({ params, user }) => {
    const { id } = params;

    invalidId(id);

    const project = await Project.findById(id).lean();

    if (!project) {
      throw new HttpError(404, "Project not found", "NOT_FOUND");
    }

    if (
      !isScope(project.domain) ||
      !PROJECT_SCOPE_IDS.includes(project.domain)
    ) {
      throw new HttpError(404, "Project not found", "NOT_FOUND");
    }

    requirePermission(user, project.domain, "view");

    return json({
      project: projectResponse(project),
    });
  },
);

// PATCH /api/projects/[id]
// Edit project details or change publication status.
export const PATCH = api<{ id: string }>(
  "user",
  async ({ req, params, user }) => {
    const { id } = params;

    invalidId(id);

    const input = await parseBody(req, updateProjectSchema);

    const project = await Project.findById(id);

    if (!project) {
      throw new HttpError(404, "Project not found", "NOT_FOUND");
    }

    const currentDomain = project.domain;

    if (
      !isScope(currentDomain) ||
      !PROJECT_SCOPE_IDS.includes(currentDomain)
    ) {
      throw new HttpError(
        409,
        "This project has an invalid domain configuration",
        "INVALID_PROJECT_DOMAIN",
      );
    }

    // Editing requires permission in the existing domain.
    requirePermission(user, currentDomain, "edit");

    // Moving a project to another domain also requires edit access there.
    if (input.domain && input.domain !== currentDomain) {
requirePermission(user, input.domain as Scope, "edit");    }

    const changedFields: string[] = [];

    if (input.title !== undefined && input.title !== project.title) {
      project.title = input.title;
      changedFields.push("title");
    }

    if (input.domain !== undefined && input.domain !== currentDomain) {
      project.domain = input.domain;
      changedFields.push("domain");
    }

    if (
      input.description !== undefined &&
      input.description !== project.description
    ) {
      project.description = input.description;
      changedFields.push("description");
    }

    if (
      input.clientName !== undefined &&
      input.clientName !== project.clientName
    ) {
      project.clientName = input.clientName;
      changedFields.push("clientName");
    }

    if (
      input.featured !== undefined &&
      input.featured !== project.featured
    ) {
      project.featured = input.featured;
      changedFields.push("featured");
    }

    if (input.slug !== undefined) {
      const nextSlug = await uniqueSlug(input.slug, id);

      if (nextSlug !== project.slug) {
        project.slug = nextSlug;
        changedFields.push("slug");
      }
    }

    let statusAction: string | null = null;

    if (input.status && input.status !== project.status) {
      if (input.status === "published") {
        requirePermission(user, currentDomain, "publish");

        project.status = "published";
        project.publishedAt = new Date();

        statusAction = "project.published";
      }

      if (input.status === "unpublished") {
        requirePermission(user, currentDomain, "unpublish");

        project.status = "unpublished";

        statusAction = "project.unpublished";
      }

      changedFields.push("status");
    }

    if (changedFields.length === 0) {
      return json({
        message: "No changes detected",
        project: projectResponse(project),
      });
    }

project.updatedBy = new Types.ObjectId(user.id);
    await project.save();

    await logActivity(user, {
      action: "project.updated",
      resourceType: "project",
      resourceId: String(project._id),
      resourceLabel: project.title,
      domain: project.domain,
      details: {
        changedFields,
      },
    });

    if (statusAction) {
      await logActivity(user, {
        action: statusAction,
        resourceType: "project",
        resourceId: String(project._id),
        resourceLabel: project.title,
        domain: project.domain,
      });
    }

    return json({
      message: "Project updated successfully",
      project: projectResponse(project),
    });
  },
);

// DELETE /api/projects/[id]
// Permanently delete a project.
export const DELETE = api<{ id: string }>(
  "user",
  async ({ params, user }) => {
    const { id } = params;

    invalidId(id);

    const project = await Project.findById(id);

    if (!project) {
      throw new HttpError(404, "Project not found", "NOT_FOUND");
    }

    if (
      !isScope(project.domain) ||
      !PROJECT_SCOPE_IDS.includes(project.domain)
    ) {
      throw new HttpError(404, "Project not found", "NOT_FOUND");
    }

    requirePermission(user, project.domain, "delete");

    const projectTitle = project.title;
    const projectDomain = project.domain;

    await Project.deleteOne({ _id: project._id });

    await logActivity(user, {
      action: "project.deleted",
      resourceType: "project",
      resourceId: String(project._id),
      resourceLabel: projectTitle,
      domain: projectDomain,
    });

    return json({
      message: "Project deleted successfully",
      id,
    });
  },
);
